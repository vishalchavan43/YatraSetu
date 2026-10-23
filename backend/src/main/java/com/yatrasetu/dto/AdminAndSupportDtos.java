package com.yatrasetu.dto;

import com.yatrasetu.domain.enums.DomainEnums.*;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

public final class AdminAndSupportDtos {
    private AdminAndSupportDtos() {}

    public record NotificationDto(
            Long id,
            NotificationType type,
            String title,
            String body,
            String actionUrl,
            Instant readAt,
            EmailDeliveryStatus emailStatus,
            Instant createdAt
    ) {}

    public record NotificationPreferenceDto(
            boolean inAppGroupUpdates,
            boolean inAppItineraryChanges,
            boolean inAppTaskAssignments,
            boolean emailImportantUpdates,
            boolean emailJoinEvents,
            boolean serverSmtpConfigured
    ) {}

    public record SubmitFeedbackRequest(
            @Size(max = 120) String name,
            @Email @Size(max = 200) String email,
            @NotNull FeedbackCategory category,
            @NotBlank @Size(min = 3, max = 200) String subject,
            @NotBlank @Size(min = 10, max = 3000) String message,
            @Size(max = 255) String pagePath
    ) {}

    public record FeedbackDto(
            Long id,
            UUID userId,
            String name,
            String email,
            FeedbackCategory category,
            String subject,
            String message,
            String pagePath,
            FeedbackStatus status,
            String adminNotes,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ReviewFeedbackRequest(
            @NotNull FeedbackStatus status,
            @Size(max = 2000) String adminNotes
    ) {}

    public record SubmitReportRequest(
            @Email @Size(max = 200) String reporterEmail,
            @NotNull ReportTargetType targetType,
            @NotBlank @Size(max = 64) String targetId,
            @Size(max = 255) String targetLabel,
            @NotNull ReportReason reason,
            @NotBlank @Size(min = 10, max = 3000) String details
    ) {}

    public record ContentReportDto(
            Long id,
            UUID reporterUserId,
            String reporterEmail,
            ReportTargetType targetType,
            String targetId,
            String targetLabel,
            ReportReason reason,
            String details,
            ReportStatus status,
            String resolutionNote,
            Instant reviewedAt,
            Instant createdAt
    ) {}

    public record ReviewReportRequest(
            @NotNull ReportStatus status,
            @Size(max = 2000) String resolutionNote
    ) {}

    public record AuditLogDto(
            Long id,
            UUID actorUserId,
            String actorEmail,
            String action,
            String entityType,
            String entityId,
            String summary,
            Instant createdAt
    ) {}

    public record AdminUserDto(
            UUID id,
            String email,
            String displayName,
            String preferredLanguage,
            boolean emailVerified,
            boolean active,
            Set<String> roles,
            Instant lastLoginAt,
            Instant createdAt
    ) {}

    public record AdminUpdateUserRequest(
            Boolean active,
            Set<String> roles
    ) {}

    public record AdminGroupModerationDto(
            UUID id,
            String name,
            String destinationLabel,
            String creatorEmail,
            GroupStatus status,
            ModerationStatus moderationStatus,
            long memberCount,
            Instant createdAt
    ) {}

    public record AdminModerateGroupRequest(
            @NotNull ModerationStatus moderationStatus,
            GroupStatus groupStatus,
            @Size(max = 400) String reason
    ) {}

    public record ApplicationSettingDto(
            String settingKey,
            String settingValue,
            String category,
            String description,
            boolean publicVisible,
            Instant updatedAt
    ) {}

    public record UpdateSettingRequest(
            @NotNull String settingValue,
            @Size(max = 300) String description,
            boolean publicVisible
    ) {}

    public record AdminOverviewDto(
            long activeUsers,
            long activeGroups,
            long publishedDestinations,
            long publishedFacilities,
            long publishedAnnouncements,
            long openFeedbackCount,
            long pendingReportsCount,
            Map<String, Long> aggregateEventsByType,
            List<FeedbackDto> recentFeedback,
            List<ContentReportDto> recentPendingReports,
            List<AuditLogDto> recentAuditActivity
    ) {}
}
