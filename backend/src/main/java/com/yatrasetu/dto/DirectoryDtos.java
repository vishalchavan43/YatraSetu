package com.yatrasetu.dto;

import com.yatrasetu.domain.enums.DomainEnums.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class DirectoryDtos {
    private DirectoryDtos() {}

    public record PilgrimageEventDto(
            Long id,
            String slug,
            String name,
            String region,
            String state,
            String description,
            Integer expectedYear,
            boolean active,
            boolean sampleData
    ) {}

    public record UpsertEventRequest(
            @NotBlank @Size(max = 120) String slug,
            @NotBlank @Size(max = 200) String name,
            @NotBlank @Size(max = 160) String region,
            @NotBlank @Size(max = 120) String state,
            @NotBlank String description,
            Integer expectedYear,
            boolean active,
            boolean sampleData
    ) {}

    public record DestinationDto(
            Long id,
            Long eventId,
            String slug,
            String name,
            String nameHi,
            String nameMr,
            String summary,
            String description,
            String locationText,
            String city,
            BigDecimal latitude,
            BigDecimal longitude,
            String visitingNotes,
            String accessibilityNotes,
            String sourceName,
            String sourceUrl,
            VerificationStatus verificationStatus,
            Instant lastVerifiedAt,
            PublicationStatus publicationStatus,
            String contentLanguage,
            boolean sampleData,
            Instant updatedAt
    ) {}

    public record DestinationDetailDto(
            DestinationDto destination,
            List<FacilityDto> nearbyFacilities
    ) {}

    public record UpsertDestinationRequest(
            Long eventId,
            @NotBlank @Size(max = 140) String slug,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 200) String nameHi,
            @Size(max = 200) String nameMr,
            @NotBlank @Size(max = 500) String summary,
            @NotBlank String description,
            @NotBlank @Size(max = 350) String locationText,
            @NotBlank @Size(max = 120) String city,
            @DecimalMin("-90.0") @DecimalMax("90.0") BigDecimal latitude,
            @DecimalMin("-180.0") @DecimalMax("180.0") BigDecimal longitude,
            String visitingNotes,
            String accessibilityNotes,
            @Size(max = 220) String sourceName,
            @Size(max = 500) String sourceUrl,
            @NotNull VerificationStatus verificationStatus,
            @NotNull PublicationStatus publicationStatus,
            @Size(max = 10) String contentLanguage,
            boolean sampleData
    ) {}

    public record FacilityDto(
            Long id,
            Long destinationId,
            String name,
            FacilityCategory category,
            String description,
            String addressText,
            String city,
            BigDecimal latitude,
            BigDecimal longitude,
            String verifiedContact,
            String accessibilityDetails,
            String sourceName,
            String sourceUrl,
            VerificationStatus verificationStatus,
            Instant lastVerifiedAt,
            PublicationStatus publicationStatus,
            boolean sponsored,
            String sponsorshipDisclosure,
            String contentLanguage,
            boolean sampleData,
            Instant updatedAt
    ) {}

    public record UpsertFacilityRequest(
            Long destinationId,
            @NotBlank @Size(max = 220) String name,
            @NotNull FacilityCategory category,
            @NotBlank String description,
            @NotBlank @Size(max = 350) String addressText,
            @NotBlank @Size(max = 120) String city,
            @DecimalMin("-90.0") @DecimalMax("90.0") BigDecimal latitude,
            @DecimalMin("-180.0") @DecimalMax("180.0") BigDecimal longitude,
            @Size(max = 200) String verifiedContact,
            @Size(max = 400) String accessibilityDetails,
            @Size(max = 220) String sourceName,
            @Size(max = 500) String sourceUrl,
            @NotNull VerificationStatus verificationStatus,
            @NotNull PublicationStatus publicationStatus,
            boolean sponsored,
            @Size(max = 300) String sponsorshipDisclosure,
            @Size(max = 10) String contentLanguage,
            boolean sampleData
    ) {}

    public record AnnouncementDto(
            Long id,
            String title,
            String content,
            AnnouncementCategory category,
            Instant publicationDate,
            Instant expirationDate,
            String sourceName,
            String sourceUrl,
            VerificationStatus verificationStatus,
            PublicationStatus publicationStatus,
            String contentLanguage,
            boolean sampleData,
            Instant updatedAt
    ) {}

    public record UpsertAnnouncementRequest(
            @NotBlank @Size(max = 250) String title,
            @NotBlank String content,
            @NotNull AnnouncementCategory category,
            Instant expirationDate,
            @NotBlank @Size(max = 220) String sourceName,
            @Size(max = 500) String sourceUrl,
            @NotNull VerificationStatus verificationStatus,
            @NotNull PublicationStatus publicationStatus,
            @Size(max = 10) String contentLanguage,
            boolean sampleData
    ) {}

    public record FaqDto(
            Long id,
            String question,
            String answer,
            String category,
            int displayOrder,
            String sourceName,
            VerificationStatus verificationStatus,
            PublicationStatus publicationStatus,
            String contentLanguage,
            boolean sampleData,
            Instant updatedAt
    ) {}

    public record UpsertFaqRequest(
            @NotBlank @Size(max = 350) String question,
            @NotBlank String answer,
            @NotBlank @Size(max = 60) String category,
            int displayOrder,
            @Size(max = 220) String sourceName,
            @NotNull VerificationStatus verificationStatus,
            @NotNull PublicationStatus publicationStatus,
            @Size(max = 10) String contentLanguage,
            boolean sampleData
    ) {}

    public record GlobalSearchResponse(
            String query,
            List<DestinationDto> destinations,
            List<FacilityDto> facilities,
            List<AnnouncementDto> announcements,
            List<FaqDto> faqs
    ) {}

    public record PlatformStatusDto(
            String environment,
            boolean smtpConfigured,
            boolean sampleDataSeeded,
            List<PilgrimageEventDto> activeEvents,
            Map<String, String> publicSettings
    ) {}
}
