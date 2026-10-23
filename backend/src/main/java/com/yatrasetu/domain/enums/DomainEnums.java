package com.yatrasetu.domain.enums;

public final class DomainEnums {
    private DomainEnums() {}

    public enum VerificationStatus {
        SAMPLE_UNVERIFIED,
        COMMUNITY_SUBMITTED,
        ADMIN_REVIEWED,
        PUBLIC_SOURCE_VERIFIED
    }

    public enum PublicationStatus {
        DRAFT,
        PUBLISHED,
        UNPUBLISHED,
        ARCHIVED
    }

    public enum FacilityCategory {
        TEMPLE_RELIGIOUS,
        RAILWAY_STATION,
        BUS_STATION,
        PUBLIC_TRANSPORT,
        PARKING_AREA,
        MEDICAL_FACILITY,
        PUBLIC_TOILET,
        DRINKING_WATER,
        FOOD_REST,
        ACCOMMODATION_INFO,
        HELP_DESK,
        VERIFIED_EMERGENCY_RESOURCE,
        ACCESSIBILITY_INFO
    }

    public enum AnnouncementCategory {
        TRAVEL_GUIDANCE,
        TRANSPORT_CHANGES,
        PUBLIC_ADVISORIES,
        EVENT_UPDATES,
        GENERAL_INFORMATION
    }

    public enum GroupVisibility {
        PRIVATE,
        SHAREABLE_SUMMARY
    }

    public enum GroupStatus {
        ACTIVE,
        CLOSED,
        ARCHIVED
    }

    public enum ModerationStatus {
        NORMAL,
        FLAGGED,
        SUSPENDED
    }

    public enum MemberRole {
        ORGANIZER,
        PARTICIPANT
    }

    public enum ParticipationStatus {
        INVITED,
        JOINED,
        LEFT,
        REMOVED
    }

    public enum ConfirmationStatus {
        PENDING,
        CONFIRMED,
        TENTATIVE,
        DECLINED
    }

    public enum JoinRequestStatus {
        PENDING,
        APPROVED,
        REJECTED,
        CANCELLED
    }

    public enum ChecklistCategory {
        DOCUMENTS,
        MEDICINES,
        CLOTHING,
        TRANSPORT,
        ACCOMMODATION,
        COMMUNICATION,
        MEETING_ARRANGEMENTS,
        OTHER
    }

    public enum TravelMode {
        INDIVIDUAL,
        FAMILY,
        GROUP
    }

    public enum NotificationType {
        GROUP_INVITATION,
        JOIN_REQUEST,
        JOIN_APPROVED,
        JOIN_REJECTED,
        ITINERARY_UPDATED,
        TASK_ASSIGNED,
        GROUP_UPDATE,
        SYSTEM_NOTICE
    }

    public enum EmailDeliveryStatus {
        NOT_REQUESTED,
        DEV_LOGGED,
        SENT,
        FAILED,
        DISABLED_NO_SMTP
    }

    public enum FeedbackCategory {
        GENERAL_FEEDBACK,
        BUG_REPORT,
        FEATURE_REQUEST,
        ACCESSIBILITY,
        USABILITY
    }

    public enum FeedbackStatus {
        OPEN,
        IN_REVIEW,
        RESOLVED,
        ARCHIVED
    }

    public enum ReportTargetType {
        DESTINATION,
        FACILITY,
        ANNOUNCEMENT,
        FAQ,
        GROUP,
        OTHER
    }

    public enum ReportReason {
        INACCURATE_INFORMATION,
        OUTDATED_DETAILS,
        SPAM_OR_MISUSE,
        PRIVACY_CONCERN,
        SAFETY_CONCERN,
        OTHER
    }

    public enum ReportStatus {
        PENDING,
        REVIEWED_FIXED,
        DISMISSED,
        ACTION_TAKEN
    }
}
