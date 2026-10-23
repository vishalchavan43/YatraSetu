package com.yatrasetu.dto;

import com.yatrasetu.domain.enums.DomainEnums.ChecklistCategory;
import com.yatrasetu.domain.enums.DomainEnums.TravelMode;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class PlannerDtos {
    private PlannerDtos() {}

    public record PlanInputRequest(
            @NotBlank @Size(max = 200) String title,
            Long destinationId,
            @NotBlank @Size(max = 200) String destinationName,
            @NotNull LocalDate arrivalDate,
            @NotNull LocalDate departureDate,
            @NotNull TravelMode travelMode,
            @Min(1) @Max(200) int travelerCount,
            boolean elderlyOrAccessibilityNeeds,
            boolean travelingWithChildren,
            @Pattern(regexp = "en|hi|mr") String preferredLanguage,
            @Size(max = 300) String accommodationPlan,
            @Size(max = 300) String transportPlan,
            @Size(max = 2000) String preferencesNotes,
            boolean syncChecklistItems
    ) {}

    public record SuggestedChecklistItem(
            ChecklistCategory category,
            String title,
            String rationale,
            int recommendedDaysBefore
    ) {}

    public record GeneratedPlanGuidance(
            int durationDays,
            List<String> keyPreparationTips,
            List<SuggestedChecklistItem> suggestedItems,
            List<DirectoryDtos.FacilityDto> verifiedOrSampleNearbyFacilities,
            String disclaimer
    ) {}

    public record UserPlanDto(
            Long id,
            String title,
            Long destinationId,
            String destinationName,
            LocalDate arrivalDate,
            LocalDate departureDate,
            TravelMode travelMode,
            int travelerCount,
            boolean elderlyOrAccessibilityNeeds,
            boolean travelingWithChildren,
            String preferredLanguage,
            String accommodationPlan,
            String transportPlan,
            String preferencesNotes,
            GeneratedPlanGuidance guidance,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record ChecklistItemDto(
            Long id,
            Long planId,
            ChecklistCategory category,
            String title,
            String notes,
            LocalDate dueDate,
            boolean completed,
            Instant completedAt,
            boolean defaultTemplate,
            boolean sampleContent,
            int sortOrder,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record UpsertChecklistItemRequest(
            ChecklistCategory category,
            @NotBlank @Size(max = 220) String title,
            @Size(max = 500) String notes,
            LocalDate dueDate,
            boolean completed
    ) {}
}
