package com.yatrasetu.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.yatrasetu.domain.entity.ChecklistItemEntity;
import com.yatrasetu.domain.entity.UserPlanEntity;
import com.yatrasetu.domain.enums.DomainEnums.ChecklistCategory;
import com.yatrasetu.domain.enums.DomainEnums.PublicationStatus;
import com.yatrasetu.domain.enums.DomainEnums.TravelMode;
import com.yatrasetu.dto.DirectoryDtos.FacilityDto;
import com.yatrasetu.dto.PlannerDtos.*;
import com.yatrasetu.exception.ApiException;
import com.yatrasetu.repository.ChecklistItemRepository;
import com.yatrasetu.repository.FacilityRepository;
import com.yatrasetu.repository.UserPlanRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlannerAndChecklistService {

    private final UserPlanRepository userPlanRepository;
    private final ChecklistItemRepository checklistRepository;
    private final FacilityRepository facilityRepository;
    private final AuditAndAnalyticsService auditService;
    private final ObjectMapper objectMapper;

    public PlannerAndChecklistService(
            UserPlanRepository userPlanRepository,
            ChecklistItemRepository checklistRepository,
            FacilityRepository facilityRepository,
            AuditAndAnalyticsService auditService,
            ObjectMapper objectMapper) {
        this.userPlanRepository = userPlanRepository;
        this.checklistRepository = checklistRepository;
        this.facilityRepository = facilityRepository;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public GeneratedPlanGuidance previewPlan(PlanInputRequest req) {
        validatePlanDates(req);
        int days = (int) ChronoUnit.DAYS.between(req.arrivalDate(), req.departureDate()) + 1;

        List<String> tips = new ArrayList<>();
        tips.add("Confirm official bathing, traffic, and pedestrian movement advisories from official state administration notices before departure.");
        tips.add("Carry printed copies of emergency contact cards and meeting-point landmarks in case mobile data congestion slows smartphone access.");
        if (req.travelMode() == TravelMode.GROUP || req.travelMode() == TravelMode.FAMILY || req.travelerCount() > 1) {
            tips.add("Designate both a primary meeting point and an outer fallback landmark outside congested ghat corridors.");
        } else {
            tips.add("Share your daily itinerary summary link with a trusted family contact before entering high-footfall areas.");
        }
        if (req.elderlyOrAccessibilityNeeds()) {
            tips.add("Schedule visits during lower-heat morning hours, carry prescription summaries, and review step-free access notes on each destination page.");
        }
        if (req.travelingWithChildren()) {
            tips.add("Prepare wrist or pocket identification cards for accompanying children with guardian name and phone number (kept offline on paper, not uploaded publicly).");
        }

        List<SuggestedChecklistItem> items = buildDeterministicChecklist(req, days);

        List<FacilityDto> nearbyFacilities = req.destinationId() == null
                ? List.of()
                : facilityRepository
                        .findByDestinationIdAndPublicationStatusAndDeletedAtIsNullOrderByCategoryAscNameAsc(
                                req.destinationId(), PublicationStatus.PUBLISHED)
                        .stream()
                        .limit(8)
                        .map(DirectoryService::toFacilityDto)
                        .toList();

        return new GeneratedPlanGuidance(
                days,
                tips,
                items,
                nearbyFacilities,
                "Generated using deterministic YatraSetu preparation rules and directory records. Verify official dates, routes, and emergency advisories directly with local authorities."
        );
    }

    @Transactional
    public UserPlanDto createPlan(UUID userId, PlanInputRequest req) {
        GeneratedPlanGuidance guidance = previewPlan(req);
        UserPlanEntity plan = new UserPlanEntity();
        plan.setUserId(userId);
        applyPlanFields(plan, req, guidance);
        userPlanRepository.save(plan);

        if (req.syncChecklistItems()) {
            syncSuggestedItemsToChecklist(userId, plan.getId(), req.arrivalDate(), guidance.suggestedItems());
        }

        auditService.recordEvent("PLAN_CREATED", "ROLE_PILGRIM", req.travelMode().name());
        return toPlanDto(plan, guidance);
    }

    @Transactional(readOnly = true)
    public List<UserPlanDto> listPlans(UUID userId) {
        return userPlanRepository.findByUserIdOrderByArrivalDateAscCreatedAtDesc(userId).stream()
                .map(p -> toPlanDto(p, readGuidance(p.getGeneratedRecommendationsJson())))
                .toList();
    }

    @Transactional
    public UserPlanDto updatePlan(UUID userId, Long planId, PlanInputRequest req) {
        UserPlanEntity plan = userPlanRepository.findByIdAndUserId(planId, userId)
                .orElseThrow(() -> ApiException.notFound("Saved pilgrimage plan not found."));
        GeneratedPlanGuidance guidance = previewPlan(req);
        applyPlanFields(plan, req, guidance);
        plan.setUpdatedAt(Instant.now());
        userPlanRepository.save(plan);

        if (req.syncChecklistItems()) {
            syncSuggestedItemsToChecklist(userId, plan.getId(), req.arrivalDate(), guidance.suggestedItems());
        }
        return toPlanDto(plan, guidance);
    }

    @Transactional
    public void deletePlan(UUID userId, Long planId) {
        UserPlanEntity plan = userPlanRepository.findByIdAndUserId(planId, userId)
                .orElseThrow(() -> ApiException.notFound("Saved pilgrimage plan not found."));
        userPlanRepository.delete(plan);
    }

    // --- Personal Checklist ---

    @Transactional(readOnly = true)
    public List<ChecklistItemDto> listChecklist(UUID userId) {
        return checklistRepository.findByUserIdOrderByCompletedAscSortOrderAscCreatedAtAsc(userId)
                .stream().map(PlannerAndChecklistService::toChecklistDto).toList();
    }

    @Transactional
    public List<ChecklistItemDto> seedStarterChecklistForUser(UUID userId) {
        if (checklistRepository.existsByUserIdAndDefaultTemplateTrue(userId)) {
            return listChecklist(userId);
        }
        record StarterRow(ChecklistCategory cat, String title, String note) {}
        List<StarterRow> defaults = List.of(
                new StarterRow(ChecklistCategory.DOCUMENTS, "Carry government photo ID & printed copies", "Sample preparation template — keep offline paper copies in a waterproof pouch"),
                new StarterRow(ChecklistCategory.MEDICINES, "Pack personal prescriptions, ORS packets & basic first-aid", "Sample preparation template — include physician note for regular medicines"),
                new StarterRow(ChecklistCategory.CLOTHING, "Pack weather-appropriate cotton footwear-friendly attire & rain/sun protection", "Sample preparation template — easy-slip footwear bag for temple zones"),
                new StarterRow(ChecklistCategory.TRANSPORT, "Save return ticket references & station/bus stand landmarks", "Sample preparation template"),
                new StarterRow(ChecklistCategory.ACCOMMODATION, "Write down stay address & host phone number on paper", "Sample preparation template"),
                new StarterRow(ChecklistCategory.COMMUNICATION, "Charge power bank & share group invite/summary with family", "Sample preparation template"),
                new StarterRow(ChecklistCategory.MEETING_ARRANGEMENTS, "Agree on a primary & fallback meeting point with your group", "Sample preparation template")
        );

        int idx = 0;
        for (StarterRow row : defaults) {
            ChecklistItemEntity item = new ChecklistItemEntity();
            item.setUserId(userId);
            item.setCategory(row.cat());
            item.setTitle(row.title());
            item.setNotes(row.note());
            item.setDefaultTemplate(true);
            item.setSampleContent(true);
            item.setSortOrder(idx++);
            checklistRepository.save(item);
        }
        return listChecklist(userId);
    }

    @Transactional
    public ChecklistItemDto addChecklistItem(UUID userId, UpsertChecklistItemRequest req) {
        ChecklistItemEntity item = new ChecklistItemEntity();
        item.setUserId(userId);
        item.setCategory(req.category() == null ? ChecklistCategory.OTHER : req.category());
        item.setTitle(req.title().trim());
        item.setNotes(req.notes() == null || req.notes().isBlank() ? null : req.notes().trim());
        item.setDueDate(req.dueDate());
        item.setCompleted(req.completed());
        item.setCompletedAt(req.completed() ? Instant.now() : null);
        checklistRepository.save(item);
        return toChecklistDto(item);
    }

    @Transactional
    public ChecklistItemDto updateChecklistItem(UUID userId, Long itemId, UpsertChecklistItemRequest req) {
        ChecklistItemEntity item = checklistRepository.findByIdAndUserId(itemId, userId)
                .orElseThrow(() -> ApiException.notFound("Checklist item not found."));
        boolean newlyCompleted = !item.isCompleted() && req.completed();
        item.setCategory(req.category() == null ? item.getCategory() : req.category());
        item.setTitle(req.title().trim());
        item.setNotes(req.notes() == null || req.notes().isBlank() ? null : req.notes().trim());
        item.setDueDate(req.dueDate());
        item.setCompleted(req.completed());
        item.setCompletedAt(req.completed() ? Instant.now() : null);
        item.setUpdatedAt(Instant.now());
        checklistRepository.save(item);

        if (newlyCompleted) {
            auditService.recordEvent("CHECKLIST_COMPLETED", "ROLE_PILGRIM", item.getCategory().name());
        }
        return toChecklistDto(item);
    }

    @Transactional
    public void deleteChecklistItem(UUID userId, Long itemId) {
        ChecklistItemEntity item = checklistRepository.findByIdAndUserId(itemId, userId)
                .orElseThrow(() -> ApiException.notFound("Checklist item not found."));
        checklistRepository.delete(item);
    }

    private void syncSuggestedItemsToChecklist(UUID userId, Long planId, java.time.LocalDate arrivalDate, List<SuggestedChecklistItem> suggested) {
        int order = 100;
        for (SuggestedChecklistItem s : suggested) {
            ChecklistItemEntity item = new ChecklistItemEntity();
            item.setUserId(userId);
            item.setPlanId(planId);
            item.setCategory(s.category());
            item.setTitle(s.title());
            item.setNotes(s.rationale());
            item.setDueDate(arrivalDate.minusDays(Math.max(1, s.recommendedDaysBefore())));
            item.setSampleContent(false);
            item.setSortOrder(order++);
            checklistRepository.save(item);
        }
    }

    private static List<SuggestedChecklistItem> buildDeterministicChecklist(PlanInputRequest req, int days) {
        List<SuggestedChecklistItem> list = new ArrayList<>();
        list.add(new SuggestedChecklistItem(ChecklistCategory.DOCUMENTS,
                "Government photo IDs & waterproof pouch for all " + req.travelerCount() + " traveler(s)",
                "Essential identification for transit and accommodation check-in", 7));
        list.add(new SuggestedChecklistItem(ChecklistCategory.MEDICINES,
                "Personal medications for " + (days + 2) + " days plus hydration salts & basic first aid",
                "Includes 2-day buffer beyond planned " + days + "-day stay", 5));
        list.add(new SuggestedChecklistItem(ChecklistCategory.CLOTHING,
                "Light breathable sets for " + days + " days, walking sandals bag & modest temple attire",
                "Suited for long walking stretches near ghats and temple queues", 4));
        list.add(new SuggestedChecklistItem(ChecklistCategory.TRANSPORT,
                "Confirm Nashik Road / CBS transit plan & save offline station directions",
                req.transportPlan() != null && !req.transportPlan().isBlank()
                        ? "Planned mode: " + req.transportPlan().trim()
                        : "Record train/bus numbers offline before departure", 10));
        list.add(new SuggestedChecklistItem(ChecklistCategory.ACCOMMODATION,
                "Verify stay address, check-in window & nearest landmark in " + req.destinationName(),
                req.accommodationPlan() != null && !req.accommodationPlan().isBlank()
                        ? "Stay note: " + req.accommodationPlan().trim()
                        : "Keep host phone number written on paper", 10));
        list.add(new SuggestedChecklistItem(ChecklistCategory.COMMUNICATION,
                "Charged 10,000mAh+ power bank, cable & written emergency contact card",
                "High crowd density can drain phone batteries faster on weak signal", 2));
        if (req.travelMode() != TravelMode.INDIVIDUAL || req.travelerCount() > 1) {
            list.add(new SuggestedChecklistItem(ChecklistCategory.MEETING_ARRANGEMENTS,
                    "Set fixed hourly check-in time & fallback meeting landmark for group",
                    "Prevents separation anxiety if mobile voice calls drop near ghats", 3));
        }
        if (req.elderlyOrAccessibilityNeeds()) {
            list.add(new SuggestedChecklistItem(ChecklistCategory.MEDICINES,
                    "Folding walking stick / support aid, blood-group & doctor contact slip",
                    "Added because accessibility / senior traveler support was selected", 5));
        }
        if (req.travelingWithChildren()) {
            list.add(new SuggestedChecklistItem(ChecklistCategory.MEETING_ARRANGEMENTS,
                    "Offline pocket guardian card for accompanying children & light dry snacks",
                    "Added for families traveling with children", 3));
        }
        return list;
    }

    private void applyPlanFields(UserPlanEntity plan, PlanInputRequest req, GeneratedPlanGuidance guidance) {
        plan.setTitle(req.title().trim());
        plan.setDestinationId(req.destinationId());
        plan.setDestinationName(req.destinationName().trim());
        plan.setArrivalDate(req.arrivalDate());
        plan.setDepartureDate(req.departureDate());
        plan.setTravelMode(req.travelMode());
        plan.setTravelerCount(req.travelerCount());
        plan.setElderlyOrAccessibilityNeeds(req.elderlyOrAccessibilityNeeds());
        plan.setTravelingWithChildren(req.travelingWithChildren());
        plan.setPreferredLanguage(req.preferredLanguage() == null ? "en" : req.preferredLanguage());
        plan.setAccommodationPlan(req.accommodationPlan() == null || req.accommodationPlan().isBlank() ? null : req.accommodationPlan().trim());
        plan.setTransportPlan(req.transportPlan() == null || req.transportPlan().isBlank() ? null : req.transportPlan().trim());
        plan.setPreferencesNotes(req.preferencesNotes() == null || req.preferencesNotes().isBlank() ? null : req.preferencesNotes().trim());
        try {
            plan.setGeneratedRecommendationsJson(objectMapper.writeValueAsString(guidance));
        } catch (Exception e) {
            throw new IllegalStateException("Failed to serialize plan guidance", e);
        }
    }

    private GeneratedPlanGuidance readGuidance(String json) {
        try {
            return objectMapper.readValue(json, GeneratedPlanGuidance.class);
        } catch (Exception e) {
            return new GeneratedPlanGuidance(1, List.of(), List.of(), List.of(), "");
        }
    }

    private static void validatePlanDates(PlanInputRequest req) {
        if (req.departureDate().isBefore(req.arrivalDate())) {
            throw ApiException.badRequest("Departure date cannot be earlier than arrival date.");
        }
        if (req.departureDate().isAfter(req.arrivalDate().plusDays(60))) {
            throw ApiException.badRequest("Plan duration cannot exceed 60 days.");
        }
    }

    private static UserPlanDto toPlanDto(UserPlanEntity p, GeneratedPlanGuidance guidance) {
        return new UserPlanDto(
                p.getId(), p.getTitle(), p.getDestinationId(), p.getDestinationName(),
                p.getArrivalDate(), p.getDepartureDate(), p.getTravelMode(), p.getTravelerCount(),
                p.isElderlyOrAccessibilityNeeds(), p.isTravelingWithChildren(), p.getPreferredLanguage(),
                p.getAccommodationPlan(), p.getTransportPlan(), p.getPreferencesNotes(),
                guidance, p.getCreatedAt(), p.getUpdatedAt()
        );
    }

    private static ChecklistItemDto toChecklistDto(ChecklistItemEntity c) {
        return new ChecklistItemDto(
                c.getId(), c.getPlanId(), c.getCategory(), c.getTitle(), c.getNotes(),
                c.getDueDate(), c.isCompleted(), c.getCompletedAt(), c.isDefaultTemplate(),
                c.isSampleContent(), c.getSortOrder(), c.getCreatedAt(), c.getUpdatedAt()
        );
    }
}
