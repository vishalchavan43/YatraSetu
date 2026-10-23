package com.yatrasetu.dto;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank(message = "Display name is required")
            @Size(min = 2, max = 120, message = "Display name must be between 2 and 120 characters")
            String displayName,

            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            @Size(max = 200)
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 128, message = "Password must be at least 8 characters")
            String password,

            @Pattern(regexp = "en|hi|mr", message = "Language must be en, hi, or mr")
            String preferredLanguage,

            boolean createStarterChecklist
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record RefreshRequest(String refreshToken) {}

    public record ForgotPasswordRequest(
            @NotBlank @Email String email
    ) {}

    public record ResetPasswordRequest(
            @NotBlank String token,
            @NotBlank @Size(min = 8, max = 128, message = "New password must be at least 8 characters")
            String newPassword
    ) {}

    public record VerifyEmailRequest(
            @NotBlank String token
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 128, message = "New password must be at least 8 characters")
            String newPassword
    ) {}

    public record DeleteAccountRequest(
            @NotBlank String currentPassword,
            @NotBlank String confirmationPhrase
    ) {}

    public record UserSummaryDto(
            UUID id,
            String email,
            String displayName,
            String preferredLanguage,
            boolean emailVerified,
            Set<String> roles,
            Instant createdAt
    ) {}

    public record AuthSessionResponse(
            UserSummaryDto user,
            String accessToken,
            String refreshToken,
            String xsrfToken,
            long expiresInSeconds,
            String emailDeliveryMode,
            String devVerificationToken
    ) {}

    public record PasswordResetTriggerResponse(
            String message,
            String emailDeliveryMode,
            String devResetToken
    ) {}

    public record UserProfileDto(
            UUID userId,
            String email,
            String displayName,
            String preferredLanguage,
            boolean emailVerified,
            Set<String> roles,
            String homeCity,
            String homeState,
            String emergencyNote,
            String dietaryNotes,
            String mobilityAccessibilityNeeds,
            boolean shareContactWithOrganizers,
            String optionalContactPhone,
            int defaultAccompanyingCount,
            Instant updatedAt
    ) {}

    public record UpdateProfileRequest(
            @NotBlank @Size(min = 2, max = 120) String displayName,
            @Pattern(regexp = "en|hi|mr") String preferredLanguage,
            @Size(max = 120) String homeCity,
            @Size(max = 120) String homeState,
            @Size(max = 400) String emergencyNote,
            @Size(max = 300) String dietaryNotes,
            @Size(max = 400) String mobilityAccessibilityNeeds,
            boolean shareContactWithOrganizers,
            @Size(max = 30) String optionalContactPhone,
            @Min(0) @Max(25) int defaultAccompanyingCount
    ) {}

    public record ActiveSessionDto(
            UUID id,
            String userAgent,
            String ipAddress,
            Instant createdAt,
            Instant expiresAt
    ) {}
}
