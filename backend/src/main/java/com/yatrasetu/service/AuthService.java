package com.yatrasetu.service;

import com.yatrasetu.config.YatraSetuProperties;
import com.yatrasetu.domain.entity.NotificationPreferenceEntity;
import com.yatrasetu.domain.entity.RefreshTokenEntity;
import com.yatrasetu.domain.entity.RoleEntity;
import com.yatrasetu.domain.entity.UserEntity;
import com.yatrasetu.domain.entity.UserProfileEntity;
import com.yatrasetu.domain.enums.DomainEnums.NotificationType;
import com.yatrasetu.dto.AuthDtos.*;
import com.yatrasetu.exception.ApiException;
import com.yatrasetu.repository.*;
import com.yatrasetu.security.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final UserProfileRepository profileRepository;
    private final NotificationPreferenceRepository prefRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenService jwtTokenService;
    private final CookieTokenHelper cookieTokenHelper;
    private final SlidingWindowRateLimiter rateLimiter;
    private final NotificationService notificationService;
    private final PlannerAndChecklistService checklistService;
    private final AuditAndAnalyticsService auditService;
    private final YatraSetuProperties props;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            UserProfileRepository profileRepository,
            NotificationPreferenceRepository prefRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenService jwtTokenService,
            CookieTokenHelper cookieTokenHelper,
            SlidingWindowRateLimiter rateLimiter,
            NotificationService notificationService,
            PlannerAndChecklistService checklistService,
            AuditAndAnalyticsService auditService,
            YatraSetuProperties props) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.profileRepository = profileRepository;
        this.prefRepository = prefRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenService = jwtTokenService;
        this.cookieTokenHelper = cookieTokenHelper;
        this.rateLimiter = rateLimiter;
        this.notificationService = notificationService;
        this.checklistService = checklistService;
        this.auditService = auditService;
        this.props = props;
    }

    @Transactional
    public AuthSessionResponse register(RegisterRequest req, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String ip = clientIp(httpReq);
        rateLimiter.checkOrThrow("auth-register:" + ip, props.security().authRateLimitPerMinute(),
                "Too many registration attempts. Please wait a minute before trying again.");

        String normalizedEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw ApiException.conflict("An account with this email address already exists.");
        }

        RoleEntity pilgrimRole = roleRepository.findByName("ROLE_PILGRIM")
                .orElseThrow(() -> new IllegalStateException("Baseline ROLE_PILGRIM missing"));

        String rawVerifyToken = TokenHashUtil.randomUrlSafeToken(28);

        UserEntity user = new UserEntity();
        user.setId(UUID.randomUUID());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setDisplayName(req.displayName().trim());
        user.setPreferredLanguage(req.preferredLanguage() == null ? "en" : req.preferredLanguage());
        user.setEmailVerified(false);
        user.setEmailVerificationTokenHash(TokenHashUtil.sha256Hex(rawVerifyToken));
        user.setEmailVerificationExpiresAt(Instant.now().plus(Duration.ofHours(48)));
        user.getRoles().add(pilgrimRole);
        userRepository.save(user);

        UserProfileEntity profile = new UserProfileEntity();
        profile.setUserId(user.getId());
        profileRepository.save(profile);

        NotificationPreferenceEntity prefs = new NotificationPreferenceEntity();
        prefs.setUserId(user.getId());
        prefRepository.save(prefs);

        if (req.createStarterChecklist()) {
            checklistService.seedStarterChecklistForUser(user.getId());
        }

        notificationService.deliverTransactionalEmail(
                user.getEmail(),
                "Verify your YatraSetu account",
                "Welcome to YatraSetu, " + user.getDisplayName() + ".\nVerify your email: "
                        + props.publicBaseUrl() + "/verify-email?token=" + rawVerifyToken);

        notificationService.notifyUser(
                user.getId(),
                NotificationType.SYSTEM_NOTICE,
                "Welcome to YatraSetu",
                "Start by building a personalized pilgrimage preparation plan or creating a private family/pilgrim coordination group.",
                "/planner",
                false
        );

        auditService.recordEvent("REGISTRATION_COMPLETED", "ROLE_PILGRIM", user.getPreferredLanguage());
        auditService.logSystemOrUserAction(user.getId(), user.getEmail(), "USER_REGISTERED", "USER", user.getId().toString(),
                "New pilgrim account registered");

        String devTokenHint = isDevOrTest() ? rawVerifyToken : null;
        return issueSession(user, httpReq, httpRes, devTokenHint);
    }

    @Transactional
    public AuthSessionResponse login(LoginRequest req, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String ip = clientIp(httpReq);
        rateLimiter.checkOrThrow("auth-login:" + ip, props.security().authRateLimitPerMinute(),
                "Too many sign-in attempts. Please wait a minute before trying again.");

        String normalizedEmail = req.email().trim().toLowerCase();
        UserEntity user = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail)
                .orElseThrow(() -> ApiException.unauthorized("Invalid email or password."));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password.");
        }
        if (!user.isActive()) {
            throw ApiException.forbidden("This account has been deactivated by an administrator.");
        }

        user.setLastLoginAt(Instant.now());
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);

        return issueSession(user, httpReq, httpRes, null);
    }

    @Transactional
    public AuthSessionResponse refresh(String bodyRefreshToken, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String rawToken = (bodyRefreshToken != null && !bodyRefreshToken.isBlank())
                ? bodyRefreshToken.trim()
                : cookieTokenHelper.readCookie(httpReq, CookieTokenHelper.REFRESH_COOKIE);

        if (rawToken == null || rawToken.isBlank()) {
            cookieTokenHelper.clearAuthCookies(httpRes);
            throw ApiException.unauthorized("No active refresh session found.");
        }

        String hash = TokenHashUtil.sha256Hex(rawToken);
        RefreshTokenEntity existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> {
                    cookieTokenHelper.clearAuthCookies(httpRes);
                    return ApiException.unauthorized("Invalid session refresh token.");
                });

        if (existing.isRevoked()) {
            // Token reuse detection: revoke all active refresh sessions for this user immediately!
            refreshTokenRepository.revokeAllForUser(existing.getUserId());
            cookieTokenHelper.clearAuthCookies(httpRes);
            throw ApiException.unauthorized("Session token was already rotated or revoked. Please sign in again.");
        }

        if (existing.getExpiresAt().isBefore(Instant.now())) {
            existing.setRevoked(true);
            refreshTokenRepository.save(existing);
            cookieTokenHelper.clearAuthCookies(httpRes);
            throw ApiException.unauthorized("Session expired. Please sign in again.");
        }

        UserEntity user = userRepository.findById(existing.getUserId())
                .filter(u -> u.isActive() && u.getDeletedAt() == null)
                .orElseThrow(() -> ApiException.unauthorized("Account is no longer active."));

        String nextRawRefresh = TokenHashUtil.randomUrlSafeToken(36);
        String nextHash = TokenHashUtil.sha256Hex(nextRawRefresh);

        existing.setRevoked(true);
        existing.setReplacedByHash(nextHash);
        refreshTokenRepository.save(existing);

        saveRefreshToken(user.getId(), nextHash, httpReq);
        String accessToken = jwtTokenService.createAccessToken(user);
        String xsrf = cookieTokenHelper.writeAuthCookies(httpRes, accessToken, nextRawRefresh);

        return new AuthSessionResponse(
                toUserSummary(user),
                accessToken,
                nextRawRefresh,
                xsrf,
                jwtTokenService.getAccessExpirationSeconds(),
                notificationService.emailDeliveryModeLabel(),
                null
        );
    }

    @Transactional
    public void logout(String bodyRefreshToken, HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String rawToken = (bodyRefreshToken != null && !bodyRefreshToken.isBlank())
                ? bodyRefreshToken.trim()
                : cookieTokenHelper.readCookie(httpReq, CookieTokenHelper.REFRESH_COOKIE);
        if (rawToken != null && !rawToken.isBlank()) {
            refreshTokenRepository.findByTokenHash(TokenHashUtil.sha256Hex(rawToken)).ifPresent(rt -> {
                rt.setRevoked(true);
                refreshTokenRepository.save(rt);
            });
        }
        cookieTokenHelper.clearAuthCookies(httpRes);
    }

    @Transactional
    public void revokeAllSessions(UUID userId, HttpServletResponse httpRes) {
        UserEntity user = requireActiveUser(userId);
        user.setTokenVersion(user.getTokenVersion() + 1);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        refreshTokenRepository.revokeAllForUser(userId);
        cookieTokenHelper.clearAuthCookies(httpRes);
        auditService.logSystemOrUserAction(user.getId(), user.getEmail(), "ALL_SESSIONS_REVOKED", "USER",
                user.getId().toString(), "User revoked all active sessions and incremented token version");
    }

    @Transactional(readOnly = true)
    public List<ActiveSessionDto> listActiveSessions(UUID userId) {
        Instant now = Instant.now();
        return refreshTokenRepository.findByUserIdAndRevokedFalseOrderByCreatedAtDesc(userId).stream()
                .filter(rt -> rt.getExpiresAt().isAfter(now))
                .limit(15)
                .map(rt -> new ActiveSessionDto(rt.getId(), rt.getUserAgent(), rt.getIpAddress(), rt.getCreatedAt(), rt.getExpiresAt()))
                .toList();
    }

    @Transactional
    public PasswordResetTriggerResponse triggerForgotPassword(ForgotPasswordRequest req, HttpServletRequest httpReq) {
        rateLimiter.checkOrThrow("auth-forgot:" + clientIp(httpReq), 10,
                "Too many password reset requests. Please try again later.");
        String genericMsg = "If an account matches that email address, password reset instructions have been prepared.";
        var userOpt = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(req.email().trim().toLowerCase());
        if (userOpt.isEmpty() || !userOpt.get().isActive()) {
            return new PasswordResetTriggerResponse(genericMsg, notificationService.emailDeliveryModeLabel(), null);
        }

        UserEntity user = userOpt.get();
        String rawReset = TokenHashUtil.randomUrlSafeToken(30);
        user.setPasswordResetTokenHash(TokenHashUtil.sha256Hex(rawReset));
        user.setPasswordResetExpiresAt(Instant.now().plus(Duration.ofMinutes(45)));
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);

        notificationService.deliverTransactionalEmail(
                user.getEmail(),
                "Reset your YatraSetu password",
                "Reset link (valid 45 minutes): " + props.publicBaseUrl() + "/reset-password?token=" + rawReset);

        auditService.logSystemOrUserAction(user.getId(), user.getEmail(), "PASSWORD_RESET_REQUESTED", "USER",
                user.getId().toString(), "Password reset token issued");

        return new PasswordResetTriggerResponse(
                genericMsg,
                notificationService.emailDeliveryModeLabel(),
                isDevOrTest() ? rawReset : null
        );
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        String hash = TokenHashUtil.sha256Hex(req.token().trim());
        UserEntity user = userRepository.findByPasswordResetTokenHashAndDeletedAtIsNull(hash)
                .orElseThrow(() -> ApiException.badRequest("Invalid or expired password reset token."));

        if (user.getPasswordResetExpiresAt() == null || user.getPasswordResetExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("This password reset link has expired. Please request a new one.");
        }

        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setPasswordResetTokenHash(null);
        user.setPasswordResetExpiresAt(null);
        user.setTokenVersion(user.getTokenVersion() + 1);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        refreshTokenRepository.revokeAllForUser(user.getId());

        auditService.logSystemOrUserAction(user.getId(), user.getEmail(), "PASSWORD_RESET_COMPLETED", "USER",
                user.getId().toString(), "Password reset completed and prior tokens invalidated");
    }

    @Transactional
    public UserSummaryDto verifyEmail(String rawToken) {
        String hash = TokenHashUtil.sha256Hex(rawToken.trim());
        UserEntity user = userRepository.findByEmailVerificationTokenHashAndDeletedAtIsNull(hash)
                .orElseThrow(() -> ApiException.badRequest("Invalid or already used verification token."));
        if (user.getEmailVerificationExpiresAt() != null && user.getEmailVerificationExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("Verification token has expired. Request a fresh link from Security Settings.");
        }
        user.setEmailVerified(true);
        user.setEmailVerificationTokenHash(null);
        user.setEmailVerificationExpiresAt(null);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        return toUserSummary(user);
    }

    @Transactional
    public PasswordResetTriggerResponse resendEmailVerification(UUID userId) {
        UserEntity user = requireActiveUser(userId);
        if (user.isEmailVerified()) {
            return new PasswordResetTriggerResponse("Your email address is already verified.", notificationService.emailDeliveryModeLabel(), null);
        }
        String rawVerify = TokenHashUtil.randomUrlSafeToken(28);
        user.setEmailVerificationTokenHash(TokenHashUtil.sha256Hex(rawVerify));
        user.setEmailVerificationExpiresAt(Instant.now().plus(Duration.ofHours(48)));
        userRepository.save(user);

        notificationService.deliverTransactionalEmail(
                user.getEmail(),
                "Verify your YatraSetu email",
                "Verify your email: " + props.publicBaseUrl() + "/verify-email?token=" + rawVerify);

        return new PasswordResetTriggerResponse(
                "Verification link generated.",
                notificationService.emailDeliveryModeLabel(),
                isDevOrTest() ? rawVerify : null
        );
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest req, HttpServletResponse httpRes) {
        UserEntity user = requireActiveUser(userId);
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Current password is incorrect.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        refreshTokenRepository.revokeAllForUser(userId);
        cookieTokenHelper.clearAuthCookies(httpRes);

        auditService.logSystemOrUserAction(user.getId(), user.getEmail(), "PASSWORD_CHANGED", "USER",
                user.getId().toString(), "Account password changed and sessions rotated");
    }

    @Transactional
    public void deleteOwnAccount(UUID userId, DeleteAccountRequest req, HttpServletResponse httpRes) {
        if (!"DELETE MY ACCOUNT".equalsIgnoreCase(req.confirmationPhrase().trim())) {
            throw ApiException.badRequest("Please type DELETE MY ACCOUNT to confirm permanent account deletion.");
        }
        UserEntity user = requireActiveUser(userId);
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("Current password is incorrect.");
        }
        String anonymizedEmail = "deleted-" + user.getId() + "@deleted.yatrasetu.invalid";
        user.setEmail(anonymizedEmail);
        user.setDisplayName("Deleted Pilgrim");
        user.setActive(false);
        user.setDeletedAt(Instant.now());
        user.setTokenVersion(user.getTokenVersion() + 1);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);

        profileRepository.deleteById(userId);
        refreshTokenRepository.revokeAllForUser(userId);
        cookieTokenHelper.clearAuthCookies(httpRes);

        auditService.logSystemOrUserAction(userId, null, "ACCOUNT_DELETED", "USER",
                userId.toString(), "User executed self-service account deletion and PII scrub");
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getMe(UUID userId) {
        return toUserSummary(requireActiveUser(userId));
    }

    private AuthSessionResponse issueSession(UserEntity user, HttpServletRequest httpReq, HttpServletResponse httpRes, String devVerificationToken) {
        String rawRefresh = TokenHashUtil.randomUrlSafeToken(36);
        String refreshHash = TokenHashUtil.sha256Hex(rawRefresh);
        saveRefreshToken(user.getId(), refreshHash, httpReq);

        String accessToken = jwtTokenService.createAccessToken(user);
        String xsrf = cookieTokenHelper.writeAuthCookies(httpRes, accessToken, rawRefresh);

        return new AuthSessionResponse(
                toUserSummary(user),
                accessToken,
                rawRefresh,
                xsrf,
                jwtTokenService.getAccessExpirationSeconds(),
                notificationService.emailDeliveryModeLabel(),
                devVerificationToken
        );
    }

    private void saveRefreshToken(UUID userId, String tokenHash, HttpServletRequest req) {
        RefreshTokenEntity entity = new RefreshTokenEntity();
        entity.setId(UUID.randomUUID());
        entity.setUserId(userId);
        entity.setTokenHash(tokenHash);
        entity.setExpiresAt(Instant.now().plusSeconds(props.security().refreshExpirationSeconds()));
        String ua = req.getHeader("User-Agent");
        entity.setUserAgent(ua != null && ua.length() > 250 ? ua.substring(0, 250) : ua);
        entity.setIpAddress(clientIp(req));
        refreshTokenRepository.save(entity);
    }

    private UserEntity requireActiveUser(UUID userId) {
        return userRepository.findById(userId)
                .filter(u -> u.isActive() && u.getDeletedAt() == null)
                .orElseThrow(() -> ApiException.unauthorized("User account not found or inactive."));
    }

    private boolean isDevOrTest() {
        return !"production".equalsIgnoreCase(props.environment()) && !"prod".equalsIgnoreCase(props.environment());
    }

    private static String clientIp(HttpServletRequest req) {
        String xff = req.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim();
        }
        return req.getRemoteAddr() == null ? "unknown" : req.getRemoteAddr();
    }

    public static UserSummaryDto toUserSummary(UserEntity u) {
        Set<String> roleNames = u.getRoles().stream().map(RoleEntity::getName).collect(Collectors.toSet());
        return new UserSummaryDto(
                u.getId(),
                u.getEmail(),
                u.getDisplayName(),
                u.getPreferredLanguage(),
                u.isEmailVerified(),
                roleNames,
                u.getCreatedAt()
        );
    }
}
