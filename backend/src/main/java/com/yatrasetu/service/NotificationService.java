package com.yatrasetu.service;

import com.yatrasetu.config.YatraSetuProperties;
import com.yatrasetu.domain.entity.NotificationEntity;
import com.yatrasetu.domain.entity.NotificationPreferenceEntity;
import com.yatrasetu.domain.entity.UserEntity;
import com.yatrasetu.domain.enums.DomainEnums.EmailDeliveryStatus;
import com.yatrasetu.domain.enums.DomainEnums.NotificationType;
import com.yatrasetu.dto.AdminAndSupportDtos.NotificationDto;
import com.yatrasetu.dto.AdminAndSupportDtos.NotificationPreferenceDto;
import com.yatrasetu.dto.PagedResponse;
import com.yatrasetu.exception.ApiException;
import com.yatrasetu.repository.NotificationPreferenceRepository;
import com.yatrasetu.repository.NotificationRepository;
import com.yatrasetu.repository.UserRepository;
import java.time.Instant;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.domain.PageRequest;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final UserRepository userRepository;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final YatraSetuProperties props;

    public NotificationService(
            NotificationRepository notificationRepository,
            NotificationPreferenceRepository preferenceRepository,
            UserRepository userRepository,
            ObjectProvider<JavaMailSender> mailSenderProvider,
            YatraSetuProperties props) {
        this.notificationRepository = notificationRepository;
        this.preferenceRepository = preferenceRepository;
        this.userRepository = userRepository;
        this.mailSenderProvider = mailSenderProvider;
        this.props = props;
    }

    public boolean isSmtpConfigured() {
        return props.mail() != null && props.mail().enabled() && mailSenderProvider.getIfAvailable() != null;
    }

    public String emailDeliveryModeLabel() {
        return isSmtpConfigured() ? "SMTP_CONFIGURED" : "DEV_NO_SMTP_CONFIGURED";
    }

    @Transactional
    public void notifyUser(UUID targetUserId, NotificationType type, String title, String body, String actionUrl, boolean eligibleForEmail) {
        NotificationPreferenceEntity prefs = getOrCreatePreferencesEntity(targetUserId);
        boolean shouldSaveInApp = switch (type) {
            case ITINERARY_UPDATED -> prefs.isInAppItineraryChanges();
            case TASK_ASSIGNED -> prefs.isInAppTaskAssignments();
            default -> prefs.isInAppGroupUpdates();
        };

        EmailDeliveryStatus emailStatus = EmailDeliveryStatus.NOT_REQUESTED;
        boolean userWantsEmail = eligibleForEmail && (
                (type == NotificationType.JOIN_REQUEST || type == NotificationType.JOIN_APPROVED || type == NotificationType.JOIN_REJECTED)
                        ? prefs.isEmailJoinEvents()
                        : prefs.isEmailImportantUpdates()
        );

        if (userWantsEmail) {
            UserEntity user = userRepository.findById(targetUserId).orElse(null);
            if (user != null && user.isActive()) {
                emailStatus = deliverTransactionalEmail(user.getEmail(), "[YatraSetu] " + title, buildEmailTemplate(user.getDisplayName(), title, body, actionUrl));
            }
        }

        if (shouldSaveInApp) {
            NotificationEntity entity = new NotificationEntity();
            entity.setUserId(targetUserId);
            entity.setType(type);
            entity.setTitle(title);
            entity.setBody(body);
            entity.setActionUrl(actionUrl);
            entity.setEmailStatus(emailStatus);
            notificationRepository.save(entity);
        }
    }

    public EmailDeliveryStatus deliverTransactionalEmail(String recipientEmail, String subject, String bodyText) {
        if (!isSmtpConfigured()) {
            log.info("[DEV-EMAIL-MODE] SMTP delivery disabled (YATRASETU_MAIL_ENABLED=false). Simulated template prepared for subject='{}'", subject);
            return EmailDeliveryStatus.DISABLED_NO_SMTP;
        }
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                SimpleMailMessage msg = new SimpleMailMessage();
                msg.setFrom(props.mail().from());
                msg.setTo(recipientEmail);
                msg.setSubject(subject);
                msg.setText(bodyText);
                sender.send(msg);
                return EmailDeliveryStatus.SENT;
            } catch (Exception ex) {
                log.warn("Email delivery attempt {} failed: {}", attempt, ex.getMessage());
            }
        }
        return EmailDeliveryStatus.FAILED;
    }

    private String buildEmailTemplate(String displayName, String heading, String message, String relativeActionUrl) {
        String linkLine = (relativeActionUrl != null && !relativeActionUrl.isBlank())
                ? "\nOpen in YatraSetu: " + props.publicBaseUrl() + relativeActionUrl + "\n"
                : "";
        return """
               Namaste %s,

               %s
               --------------------------------------------------
               %s
               %s
               --
               YatraSetu — Your Journey, Connected.
               Independent pilgrimage planning & group coordination platform.
               Manage notification preferences anytime in your account settings.
               """.formatted(displayName, heading, message, linkLine);
    }

    @Transactional(readOnly = true)
    public PagedResponse<NotificationDto> listNotifications(UUID userId, boolean unreadOnly, int page, int size) {
        var pageable = PageRequest.of(Math.max(0, page), Math.min(50, Math.max(1, size)));
        var res = unreadOnly
                ? notificationRepository.findByUserIdAndReadAtIsNullOrderByCreatedAtDesc(userId, pageable)
                : notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        var mapped = res.getContent().stream().map(NotificationService::toDto).toList();
        return PagedResponse.from(res, mapped);
    }

    @Transactional(readOnly = true)
    public long countUnread(UUID userId) {
        return notificationRepository.countByUserIdAndReadAtIsNull(userId);
    }

    @Transactional
    public NotificationDto markRead(UUID userId, Long notificationId) {
        NotificationEntity entity = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> ApiException.notFound("Notification not found."));
        if (entity.getReadAt() == null) {
            entity.setReadAt(Instant.now());
            notificationRepository.save(entity);
        }
        return toDto(entity);
    }

    @Transactional
    public int markAllRead(UUID userId) {
        return notificationRepository.markAllReadForUser(userId);
    }

    @Transactional
    public NotificationPreferenceDto getPreferences(UUID userId) {
        var entity = getOrCreatePreferencesEntity(userId);
        return toPrefDto(entity);
    }

    @Transactional
    public NotificationPreferenceDto updatePreferences(UUID userId, NotificationPreferenceDto req) {
        var entity = getOrCreatePreferencesEntity(userId);
        entity.setInAppGroupUpdates(req.inAppGroupUpdates());
        entity.setInAppItineraryChanges(req.inAppItineraryChanges());
        entity.setInAppTaskAssignments(req.inAppTaskAssignments());
        entity.setEmailImportantUpdates(req.emailImportantUpdates());
        entity.setEmailJoinEvents(req.emailJoinEvents());
        entity.setUpdatedAt(Instant.now());
        preferenceRepository.save(entity);
        return toPrefDto(entity);
    }

    private NotificationPreferenceEntity getOrCreatePreferencesEntity(UUID userId) {
        return preferenceRepository.findById(userId).orElseGet(() -> {
            NotificationPreferenceEntity created = new NotificationPreferenceEntity();
            created.setUserId(userId);
            return preferenceRepository.save(created);
        });
    }

    private NotificationPreferenceDto toPrefDto(NotificationPreferenceEntity e) {
        return new NotificationPreferenceDto(
                e.isInAppGroupUpdates(),
                e.isInAppItineraryChanges(),
                e.isInAppTaskAssignments(),
                e.isEmailImportantUpdates(),
                e.isEmailJoinEvents(),
                isSmtpConfigured()
        );
    }

    public static NotificationDto toDto(NotificationEntity e) {
        return new NotificationDto(
                e.getId(),
                e.getType(),
                e.getTitle(),
                e.getBody(),
                e.getActionUrl(),
                e.getReadAt(),
                e.getEmailStatus(),
                e.getCreatedAt()
        );
    }
}
