package com.yatrasetu.dto;

import com.yatrasetu.domain.enums.DomainEnums.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public final class GroupDtos {
    private GroupDtos() {}

    public record CreateGroupRequest(
            @NotBlank(message = "Group name is required")
            @Size(min = 3, max = 160)
            String name,
            @Size(max = 2000) String description,
            Long destinationId,
            @NotBlank(message = "Pilgrimage destination is required")
            @Size(max = 200)
            String destinationLabel,
            @NotNull(message = "Arrival date is required") LocalDate arrivalDate,
            @NotNull(message = "Departure date is required") LocalDate departureDate,
            @Pattern(regexp = "en|hi|mr") String preferredLanguage,
            @NotNull GroupVisibility visibility,
            boolean joinApprovalRequired,
            @Size(max = 255) String organizerContactPreference,
            @Size(max = 3000) String travelNotes,
            @Min(2) @Max(500) Integer maxMembers
    ) {}

    public record UpdateGroupRequest(
            @NotBlank @Size(min = 3, max = 160) String name,
            @Size(max = 2000) String description,
            Long destinationId,
            @NotBlank @Size(max = 200) String destinationLabel,
            @NotNull LocalDate arrivalDate,
            @NotNull LocalDate departureDate,
            @Pattern(regexp = "en|hi|mr") String preferredLanguage,
            @NotNull GroupVisibility visibility,
            boolean joinApprovalRequired,
            @Size(max = 255) String organizerContactPreference,
            @Size(max = 3000) String travelNotes,
            @Min(2) @Max(500) int maxMembers
    ) {}

    public record GroupSummaryDto(
            UUID id,
            String name,
            String description,
            Long destinationId,
            String destinationLabel,
            LocalDate arrivalDate,
            LocalDate departureDate,
            String preferredLanguage,
            GroupVisibility visibility,
            boolean joinApprovalRequired,
            String organizerContactPreference,
            String travelNotes,
            int maxMembers,
            String shareSlug,
            boolean shareEnabled,
            GroupStatus status,
            ModerationStatus moderationStatus,
            MemberRole myRole,
            ConfirmationStatus myConfirmationStatus,
            int myAccompanyingFamilyCount,
            long memberCount,
            long totalHeadcount,
            long pendingJoinRequests,
            long openTaskCount,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ParticipantDto(
            Long membershipId,
            UUID userId,
            String displayName,
            MemberRole role,
            ConfirmationStatus confirmationStatus,
            int accompanyingFamilyCount,
            boolean emergencyContactShared,
            String sharedContactPhone,
            String sharedEmergencyNote,
            Instant joinedAt
    ) {}

    public record UpdateMyMembershipRequest(
            @NotNull ConfirmationStatus confirmationStatus,
            @Min(0) @Max(25) int accompanyingFamilyCount,
            boolean emergencyContactShared
    ) {}

    public record UpdateMemberRoleRequest(
            @NotNull MemberRole role
    ) {}

    public record InvitationDto(
            UUID id,
            UUID groupId,
            String inviteCode,
            String inviteToken,
            String label,
            Integer maxUses,
            int useCount,
            Instant expiresAt,
            boolean revoked,
            Instant createdAt
    ) {}

    public record CreateInvitationRequest(
            @Size(max = 120) String label,
            @Min(1) @Max(500) Integer maxUses,
            @Min(1) @Max(8760) Integer expiresInHours
    ) {}

    public record JoinGroupByInviteRequest(
            @NotBlank(message = "Invitation code or token is required")
            String codeOrToken,
            @Size(max = 500) String message,
            @Min(0) @Max(25) int accompanyingFamilyCount
    ) {}

    public record JoinResultDto(
            String outcome, // JOINED_IMMEDIATELY or REQUEST_PENDING
            UUID groupId,
            String groupName,
            Long joinRequestId,
            String message
    ) {}

    public record JoinRequestDto(
            Long id,
            UUID groupId,
            String groupName,
            UUID userId,
            String requesterDisplayName,
            String message,
            int accompanyingFamilyCount,
            JoinRequestStatus status,
            String reviewNote,
            Instant reviewedAt,
            Instant createdAt
    ) {}

    public record ReviewJoinRequestDto(
            boolean approve,
            @Size(max = 500) String reviewNote
    ) {}

    public record ItineraryItemDto(
            Long id,
            UUID groupId,
            String groupName,
            LocalDate activityDate,
            LocalTime startTime,
            LocalTime endTime,
            String title,
            String description,
            String locationName,
            Long destinationId,
            BigDecimal latitude,
            BigDecimal longitude,
            String preparationNotes,
            int sortOrder,
            String creatorDisplayName,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record UpsertItineraryRequest(
            @NotNull LocalDate activityDate,
            LocalTime startTime,
            LocalTime endTime,
            @NotBlank @Size(max = 200) String title,
            @Size(max = 2000) String description,
            @NotBlank @Size(max = 255) String locationName,
            Long destinationId,
            @DecimalMin("-90.0") @DecimalMax("90.0") BigDecimal latitude,
            @DecimalMin("-180.0") @DecimalMax("180.0") BigDecimal longitude,
            @Size(max = 2000) String preparationNotes,
            Integer sortOrder
    ) {}

    public record ReorderItineraryRequest(
            @NotEmpty List<Long> orderedItemIds
    ) {}

    public record GroupTaskDto(
            Long id,
            UUID groupId,
            ChecklistCategory category,
            String title,
            String description,
            UUID assignedToUserId,
            String assignedToDisplayName,
            LocalDate dueDate,
            boolean completed,
            String completedByDisplayName,
            Instant completedAt,
            boolean sampleContent,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record UpsertGroupTaskRequest(
            @NotNull ChecklistCategory category,
            @NotBlank @Size(max = 220) String title,
            @Size(max = 600) String description,
            UUID assignedToUserId,
            LocalDate dueDate,
            boolean completed
    ) {}

    public record MeetingPointDto(
            Long id,
            UUID groupId,
            String name,
            String description,
            String addressText,
            BigDecimal latitude,
            BigDecimal longitude,
            LocalDate meetingDate,
            LocalTime meetingTime,
            String instructions,
            boolean fallbackPoint,
            Instant updatedAt
    ) {}

    public record UpsertMeetingPointRequest(
            @NotBlank @Size(max = 200) String name,
            @Size(max = 1500) String description,
            @NotBlank @Size(max = 350) String addressText,
            @DecimalMin("-90.0") @DecimalMax("90.0") BigDecimal latitude,
            @DecimalMin("-180.0") @DecimalMax("180.0") BigDecimal longitude,
            LocalDate meetingDate,
            LocalTime meetingTime,
            @Size(max = 2000) String instructions,
            boolean fallbackPoint
    ) {}

    public record ShareSettingsRequest(
            boolean shareEnabled,
            boolean regenerateSlug
    ) {}

    public record PublicSharedGroupSummaryDto(
            String groupName,
            String description,
            String destinationLabel,
            LocalDate arrivalDate,
            LocalDate departureDate,
            String preferredLanguage,
            GroupStatus status,
            String travelNotes,
            long confirmedParticipantCount,
            List<PublicItinerarySummaryItem> itinerary,
            List<PublicMeetingPointSummaryItem> meetingPoints
    ) {
        public record PublicItinerarySummaryItem(
                LocalDate activityDate,
                LocalTime startTime,
                LocalTime endTime,
                String title,
                String locationName,
                String preparationNotes
        ) {}

        public record PublicMeetingPointSummaryItem(
                String name,
                String addressText,
                BigDecimal latitude,
                BigDecimal longitude,
                LocalDate meetingDate,
                LocalTime meetingTime,
                String instructions,
                boolean fallbackPoint
        ) {}
    }

    public record GroupStatusChangeRequest(
            @NotNull GroupStatus status
    ) {}
}
