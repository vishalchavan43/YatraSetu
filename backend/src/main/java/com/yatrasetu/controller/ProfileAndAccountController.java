package com.yatrasetu.controller;

import com.yatrasetu.dto.AuthDtos.*;
import com.yatrasetu.security.YatraUserPrincipal;
import com.yatrasetu.service.AuthService;
import com.yatrasetu.service.ProfileService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/me")
@Tag(name = "User Profile & Account Security")
public class ProfileAndAccountController {

    private final ProfileService profileService;
    private final AuthService authService;

    public ProfileAndAccountController(ProfileService profileService, AuthService authService) {
        this.profileService = profileService;
        this.authService = authService;
    }

    @GetMapping("/profile")
    public UserProfileDto getProfile() {
        return profileService.getProfile(YatraUserPrincipal.requireCurrent().id());
    }

    @PutMapping("/profile")
    public UserProfileDto updateProfile(@Valid @RequestBody UpdateProfileRequest req) {
        return profileService.updateProfile(YatraUserPrincipal.requireCurrent().id(), req);
    }

    @GetMapping("/sessions")
    public List<ActiveSessionDto> listSessions() {
        return authService.listActiveSessions(YatraUserPrincipal.requireCurrent().id());
    }

    @PostMapping("/revoke-all-sessions")
    public Map<String, String> revokeAllSessions(HttpServletResponse httpRes) {
        authService.revokeAllSessions(YatraUserPrincipal.requireCurrent().id(), httpRes);
        return Map.of("message", "All active sessions have been revoked. Please sign in again.");
    }

    @PostMapping("/change-password")
    public Map<String, String> changePassword(
            @Valid @RequestBody ChangePasswordRequest req,
            HttpServletResponse httpRes) {
        authService.changePassword(YatraUserPrincipal.requireCurrent().id(), req, httpRes);
        return Map.of("message", "Password updated and prior sessions invalidated.");
    }

    @PostMapping("/delete-account")
    public Map<String, String> deleteAccount(
            @Valid @RequestBody DeleteAccountRequest req,
            HttpServletResponse httpRes) {
        authService.deleteOwnAccount(YatraUserPrincipal.requireCurrent().id(), req, httpRes);
        return Map.of("message", "Your account and personal profile details have been deleted.");
    }
}
