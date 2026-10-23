package com.yatrasetu.controller;

import com.yatrasetu.domain.enums.DomainEnums.*;
import com.yatrasetu.dto.AdminAndSupportDtos.*;
import com.yatrasetu.dto.DirectoryDtos.*;
import com.yatrasetu.dto.PagedResponse;
import com.yatrasetu.security.YatraUserPrincipal;
import com.yatrasetu.service.AdminService;
import com.yatrasetu.service.AuditAndAnalyticsService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Administrator Dashboard & Moderation")
public class AdminController {

    private final AdminService adminService;
    private final AuditAndAnalyticsService auditService;

    public AdminController(AdminService adminService, AuditAndAnalyticsService auditService) {
        this.adminService = adminService;
        this.auditService = auditService;
    }

    @GetMapping("/overview")
    public AdminOverviewDto overview() {
        return adminService.getOverview();
    }

    // Users
    @GetMapping("/users")
    public PagedResponse<AdminUserDto> users(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.searchUsers(q, page, size);
    }

    @PutMapping("/users/{userId}")
    public AdminUserDto updateUser(@PathVariable UUID userId, @Valid @RequestBody AdminUpdateUserRequest req) {
        return adminService.updateUser(YatraUserPrincipal.requireCurrent(), userId, req);
    }

    // Group Moderation
    @GetMapping("/groups")
    public PagedResponse<AdminGroupModerationDto> groups(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ModerationStatus moderationStatus,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.searchGroups(q, moderationStatus, page, size);
    }

    @PutMapping("/groups/{groupId}/moderation")
    public AdminGroupModerationDto moderateGroup(
            @PathVariable UUID groupId,
            @Valid @RequestBody AdminModerateGroupRequest req) {
        return adminService.moderateGroup(YatraUserPrincipal.requireCurrent(), groupId, req);
    }

    // Destinations Lifecycle
    @GetMapping("/destinations")
    public PagedResponse<DestinationDto> destinations(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.listDestinationsAdmin(q, page, size);
    }

    @PostMapping("/destinations")
    @ResponseStatus(HttpStatus.CREATED)
    public DestinationDto createDestination(@Valid @RequestBody UpsertDestinationRequest req) {
        return adminService.createDestination(YatraUserPrincipal.requireCurrent(), req);
    }

    @PutMapping("/destinations/{id}")
    public DestinationDto updateDestination(@PathVariable Long id, @Valid @RequestBody UpsertDestinationRequest req) {
        return adminService.updateDestination(YatraUserPrincipal.requireCurrent(), id, req);
    }

    @PatchMapping("/destinations/{id}/status")
    public DestinationDto setDestinationStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        PublicationStatus status = PublicationStatus.valueOf(body.get("publicationStatus"));
        return adminService.setDestinationStatus(YatraUserPrincipal.requireCurrent(), id, status);
    }

    @DeleteMapping("/destinations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDestination(@PathVariable Long id) {
        adminService.deleteDestination(YatraUserPrincipal.requireCurrent(), id);
    }

    // Facilities Lifecycle
    @GetMapping("/facilities")
    public PagedResponse<FacilityDto> facilities(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) FacilityCategory category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.listFacilitiesAdmin(q, category, page, size);
    }

    @PostMapping("/facilities")
    @ResponseStatus(HttpStatus.CREATED)
    public FacilityDto createFacility(@Valid @RequestBody UpsertFacilityRequest req) {
        return adminService.createFacility(YatraUserPrincipal.requireCurrent(), req);
    }

    @PutMapping("/facilities/{id}")
    public FacilityDto updateFacility(@PathVariable Long id, @Valid @RequestBody UpsertFacilityRequest req) {
        return adminService.updateFacility(YatraUserPrincipal.requireCurrent(), id, req);
    }

    @PatchMapping("/facilities/{id}/status")
    public FacilityDto setFacilityStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        PublicationStatus status = PublicationStatus.valueOf(body.get("publicationStatus"));
        return adminService.setFacilityStatus(YatraUserPrincipal.requireCurrent(), id, status);
    }

    @DeleteMapping("/facilities/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFacility(@PathVariable Long id) {
        adminService.deleteFacility(YatraUserPrincipal.requireCurrent(), id);
    }

    // Announcements Lifecycle
    @GetMapping("/announcements")
    public PagedResponse<AnnouncementDto> announcements(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.listAnnouncementsAdmin(q, page, size);
    }

    @PostMapping("/announcements")
    @ResponseStatus(HttpStatus.CREATED)
    public AnnouncementDto createAnnouncement(@Valid @RequestBody UpsertAnnouncementRequest req) {
        return adminService.createAnnouncement(YatraUserPrincipal.requireCurrent(), req);
    }

    @PutMapping("/announcements/{id}")
    public AnnouncementDto updateAnnouncement(@PathVariable Long id, @Valid @RequestBody UpsertAnnouncementRequest req) {
        return adminService.updateAnnouncement(YatraUserPrincipal.requireCurrent(), id, req);
    }

    @PatchMapping("/announcements/{id}/status")
    public AnnouncementDto setAnnouncementStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        PublicationStatus status = PublicationStatus.valueOf(body.get("publicationStatus"));
        return adminService.setAnnouncementStatus(YatraUserPrincipal.requireCurrent(), id, status);
    }

    @DeleteMapping("/announcements/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAnnouncement(@PathVariable Long id) {
        adminService.deleteAnnouncement(YatraUserPrincipal.requireCurrent(), id);
    }

    // FAQs Lifecycle
    @GetMapping("/faqs")
    public PagedResponse<FaqDto> faqs(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.listFaqsAdmin(q, page, size);
    }

    @PostMapping("/faqs")
    @ResponseStatus(HttpStatus.CREATED)
    public FaqDto createFaq(@Valid @RequestBody UpsertFaqRequest req) {
        return adminService.createFaq(YatraUserPrincipal.requireCurrent(), req);
    }

    @PutMapping("/faqs/{id}")
    public FaqDto updateFaq(@PathVariable Long id, @Valid @RequestBody UpsertFaqRequest req) {
        return adminService.updateFaq(YatraUserPrincipal.requireCurrent(), id, req);
    }

    @DeleteMapping("/faqs/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFaq(@PathVariable Long id) {
        adminService.deleteFaq(YatraUserPrincipal.requireCurrent(), id);
    }

    // Moderation queues
    @GetMapping("/feedback")
    public PagedResponse<FeedbackDto> feedback(
            @RequestParam(required = false) FeedbackStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.listFeedbackAdmin(status, page, size);
    }

    @PutMapping("/feedback/{id}")
    public FeedbackDto reviewFeedback(@PathVariable Long id, @Valid @RequestBody ReviewFeedbackRequest req) {
        return adminService.reviewFeedback(YatraUserPrincipal.requireCurrent(), id, req);
    }

    @GetMapping("/reports")
    public PagedResponse<ContentReportDto> reports(
            @RequestParam(required = false) ReportStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return adminService.listReportsAdmin(status, page, size);
    }

    @PutMapping("/reports/{id}")
    public ContentReportDto reviewReport(@PathVariable Long id, @Valid @RequestBody ReviewReportRequest req) {
        return adminService.reviewReport(YatraUserPrincipal.requireCurrent(), id, req);
    }

    // Audit Logs
    @GetMapping("/audit-logs")
    public PagedResponse<AuditLogDto> auditLogs(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size) {
        return auditService.searchAuditLogs(q, page, size);
    }

    // Settings & Multi-Pilgrimage Events
    @GetMapping("/settings")
    public List<ApplicationSettingDto> settings() {
        return adminService.listAllSettings();
    }

    @PutMapping("/settings/{key}")
    public ApplicationSettingDto updateSetting(
            @PathVariable String key,
            @Valid @RequestBody UpdateSettingRequest req) {
        return adminService.updateSetting(YatraUserPrincipal.requireCurrent(), key, req);
    }

    @GetMapping("/events")
    public List<PilgrimageEventDto> events() {
        return adminService.listAllEventsAdmin();
    }

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.CREATED)
    public PilgrimageEventDto createEvent(@Valid @RequestBody UpsertEventRequest req) {
        return adminService.createOrUpdateEvent(YatraUserPrincipal.requireCurrent(), null, req);
    }

    @PutMapping("/events/{id}")
    public PilgrimageEventDto updateEvent(@PathVariable Long id, @Valid @RequestBody UpsertEventRequest req) {
        return adminService.createOrUpdateEvent(YatraUserPrincipal.requireCurrent(), id, req);
    }
}
