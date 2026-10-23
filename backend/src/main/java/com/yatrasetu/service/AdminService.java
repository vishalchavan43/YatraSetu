package com.yatrasetu.service;

import com.yatrasetu.domain.entity.*;
import com.yatrasetu.domain.enums.DomainEnums.*;
import com.yatrasetu.dto.AdminAndSupportDtos.*;
import com.yatrasetu.dto.DirectoryDtos.*;
import com.yatrasetu.dto.PagedResponse;
import com.yatrasetu.exception.ApiException;
import com.yatrasetu.repository.*;
import com.yatrasetu.security.YatraUserPrincipal;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PilgrimageGroupRepository groupRepository;
    private final GroupMembershipRepository membershipRepository;
    private final PilgrimageEventRepository eventRepository;
    private final DestinationRepository destinationRepository;
    private final FacilityRepository facilityRepository;
    private final AnnouncementRepository announcementRepository;
    private final FaqRepository faqRepository;
    private final FeedbackRepository feedbackRepository;
    private final ContentReportRepository reportRepository;
    private final ApplicationSettingRepository settingRepository;
    private final AuditAndAnalyticsService auditService;

    public AdminService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            RefreshTokenRepository refreshTokenRepository,
            PilgrimageGroupRepository groupRepository,
            GroupMembershipRepository membershipRepository,
            PilgrimageEventRepository eventRepository,
            DestinationRepository destinationRepository,
            FacilityRepository facilityRepository,
            AnnouncementRepository announcementRepository,
            FaqRepository faqRepository,
            FeedbackRepository feedbackRepository,
            ContentReportRepository reportRepository,
            ApplicationSettingRepository settingRepository,
            AuditAndAnalyticsService auditService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.groupRepository = groupRepository;
        this.membershipRepository = membershipRepository;
        this.eventRepository = eventRepository;
        this.destinationRepository = destinationRepository;
        this.facilityRepository = facilityRepository;
        this.announcementRepository = announcementRepository;
        this.faqRepository = faqRepository;
        this.feedbackRepository = feedbackRepository;
        this.reportRepository = reportRepository;
        this.settingRepository = settingRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public AdminOverviewDto getOverview() {
        long activeUsers = userRepository.countByActiveTrueAndDeletedAtIsNull();
        long activeGroups = groupRepository.countByStatusAndDeletedAtIsNull(GroupStatus.ACTIVE);
        long pubDest = destinationRepository.countByPublicationStatusAndDeletedAtIsNull(PublicationStatus.PUBLISHED);
        long pubFac = facilityRepository.countByPublicationStatusAndDeletedAtIsNull(PublicationStatus.PUBLISHED);
        long pubAnn = announcementRepository.countByPublicationStatus(PublicationStatus.PUBLISHED);
        long openFeedback = feedbackRepository.countByStatus(FeedbackStatus.OPEN);
        long pendingReports = reportRepository.countByStatus(ReportStatus.PENDING);

        List<FeedbackDto> recentFb = feedbackRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 5))
                .getContent().stream().map(FeedbackAndReportService::toFeedbackDto).toList();
        List<ContentReportDto> recentRep = reportRepository.findByStatusOrderByCreatedAtDesc(ReportStatus.PENDING, PageRequest.of(0, 5))
                .getContent().stream().map(FeedbackAndReportService::toReportDto).toList();

        return new AdminOverviewDto(
                activeUsers,
                activeGroups,
                pubDest,
                pubFac,
                pubAnn,
                openFeedback,
                pendingReports,
                auditService.aggregateCounts(),
                recentFb,
                recentRep,
                auditService.recentAuditLogs(8)
        );
    }

    // --- User Management ---

    @Transactional(readOnly = true)
    public PagedResponse<AdminUserDto> searchUsers(String q, int page, int size) {
        String pattern = toPattern(q);
        var res = userRepository.searchUsers(pattern, PageRequest.of(Math.max(0, page), clampSize(size)));
        return PagedResponse.from(res, res.getContent().stream().map(AdminService::toAdminUserDto).toList());
    }

    @Transactional
    public AdminUserDto updateUser(YatraUserPrincipal admin, UUID targetUserId, AdminUpdateUserRequest req) {
        UserEntity user = userRepository.findById(targetUserId)
                .filter(u -> u.getDeletedAt() == null)
                .orElseThrow(() -> ApiException.notFound("User not found."));

        if (admin.id().equals(targetUserId)) {
            if (Boolean.FALSE.equals(req.active())) {
                throw ApiException.badRequest("You cannot deactivate your own administrator account.");
            }
            if (req.roles() != null && !req.roles().contains("ROLE_ADMIN")) {
                throw ApiException.badRequest("You cannot remove ROLE_ADMIN from your own account.");
            }
        }

        if (req.active() != null) {
            user.setActive(req.active());
        }
        if (req.roles() != null && !req.roles().isEmpty()) {
            Set<RoleEntity> resolved = new HashSet<>();
            for (String rName : req.roles()) {
                RoleEntity role = roleRepository.findByName(rName)
                        .orElseThrow(() -> ApiException.badRequest("Unknown role: " + rName));
                resolved.add(role);
            }
            user.setRoles(resolved);
        }
        user.setTokenVersion(user.getTokenVersion() + 1);
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);
        if (!user.isActive()) {
            refreshTokenRepository.revokeAllForUser(user.getId());
        }

        auditService.logAction(admin, "ADMIN_USER_UPDATED", "USER", user.getId().toString(),
                "Updated active=" + user.isActive() + ", roles=" + user.getRoles().stream().map(RoleEntity::getName).toList());
        return toAdminUserDto(user);
    }

    // --- Group Moderation ---

    @Transactional(readOnly = true)
    public PagedResponse<AdminGroupModerationDto> searchGroups(String q, ModerationStatus moderationStatus, int page, int size) {
        String pattern = toPattern(q);
        boolean filterMod = moderationStatus != null;
        ModerationStatus safeMod = moderationStatus == null ? ModerationStatus.NORMAL : moderationStatus;
        var res = groupRepository.searchForAdmin(pattern, filterMod, safeMod, PageRequest.of(Math.max(0, page), clampSize(size)));

        List<AdminGroupModerationDto> mapped = res.getContent().stream().map(g -> {
            String creatorEmail = userRepository.findById(g.getCreatedBy()).map(UserEntity::getEmail).orElse("unknown");
            long count = membershipRepository.countByGroupIdAndParticipationStatus(g.getId(), ParticipationStatus.JOINED);
            return new AdminGroupModerationDto(
                    g.getId(), g.getName(), g.getDestinationLabel(), creatorEmail,
                    g.getStatus(), g.getModerationStatus(), count, g.getCreatedAt());
        }).toList();

        return PagedResponse.from(res, mapped);
    }

    @Transactional
    public AdminGroupModerationDto moderateGroup(YatraUserPrincipal admin, UUID groupId, AdminModerateGroupRequest req) {
        PilgrimageGroupEntity group = groupRepository.findByIdAndDeletedAtIsNull(groupId)
                .orElseThrow(() -> ApiException.notFound("Group not found."));
        group.setModerationStatus(req.moderationStatus());
        if (req.groupStatus() != null) {
            group.setStatus(req.groupStatus());
        }
        if (req.moderationStatus() == ModerationStatus.SUSPENDED) {
            group.setShareEnabled(false);
        }
        group.setUpdatedAt(Instant.now());
        groupRepository.save(group);

        auditService.logAction(admin, "GROUP_MODERATED", "GROUP", groupId.toString(),
                "Set moderation=" + req.moderationStatus() + " for group " + group.getName());

        String creatorEmail = userRepository.findById(group.getCreatedBy()).map(UserEntity::getEmail).orElse("unknown");
        long count = membershipRepository.countByGroupIdAndParticipationStatus(group.getId(), ParticipationStatus.JOINED);
        return new AdminGroupModerationDto(group.getId(), group.getName(), group.getDestinationLabel(),
                creatorEmail, group.getStatus(), group.getModerationStatus(), count, group.getCreatedAt());
    }

    // --- Destinations Management ---

    @Transactional(readOnly = true)
    public PagedResponse<DestinationDto> listDestinationsAdmin(String q, int page, int size) {
        var res = destinationRepository.searchAllForAdmin(toPattern(q), PageRequest.of(Math.max(0, page), clampSize(size)));
        return PagedResponse.from(res, res.getContent().stream().map(DirectoryService::toDestinationDto).toList());
    }

    @Transactional
    public DestinationDto createDestination(YatraUserPrincipal admin, UpsertDestinationRequest req) {
        String slug = req.slug().trim().toLowerCase();
        if (destinationRepository.existsBySlug(slug)) {
            throw ApiException.conflict("A destination with slug '" + slug + "' already exists.");
        }
        DestinationEntity d = new DestinationEntity();
        applyDestination(d, req);
        d.setSlug(slug);
        d.setCreatedBy(admin.id());
        destinationRepository.save(d);

        auditService.logAction(admin, "DESTINATION_CREATED", "DESTINATION", d.getId().toString(),
                "Created destination '" + d.getName() + "' [" + d.getPublicationStatus() + "]");
        return DirectoryService.toDestinationDto(d);
    }

    @Transactional
    public DestinationDto updateDestination(YatraUserPrincipal admin, Long id, UpsertDestinationRequest req) {
        DestinationEntity d = destinationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> ApiException.notFound("Destination not found."));
        applyDestination(d, req);
        d.setSlug(req.slug().trim().toLowerCase());
        d.setUpdatedAt(Instant.now());
        destinationRepository.save(d);

        auditService.logAction(admin, "DESTINATION_UPDATED", "DESTINATION", d.getId().toString(),
                "Updated destination '" + d.getName() + "' -> " + d.getPublicationStatus());
        return DirectoryService.toDestinationDto(d);
    }

    @Transactional
    public DestinationDto setDestinationStatus(YatraUserPrincipal admin, Long id, PublicationStatus status) {
        DestinationEntity d = destinationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> ApiException.notFound("Destination not found."));
        d.setPublicationStatus(status);
        d.setUpdatedAt(Instant.now());
        destinationRepository.save(d);
        auditService.logAction(admin, "DESTINATION_STATUS_" + status.name(), "DESTINATION", id.toString(),
                "Changed destination '" + d.getName() + "' status to " + status);
        return DirectoryService.toDestinationDto(d);
    }

    @Transactional
    public void deleteDestination(YatraUserPrincipal admin, Long id) {
        DestinationEntity d = destinationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> ApiException.notFound("Destination not found."));
        d.setDeletedAt(Instant.now());
        d.setPublicationStatus(PublicationStatus.ARCHIVED);
        destinationRepository.save(d);
        auditService.logAction(admin, "DESTINATION_DELETED", "DESTINATION", id.toString(),
                "Soft-deleted destination '" + d.getName() + "'");
    }

    // --- Facilities Management ---

    @Transactional(readOnly = true)
    public PagedResponse<FacilityDto> listFacilitiesAdmin(String q, FacilityCategory category, int page, int size) {
        boolean filterCat = category != null;
        FacilityCategory safeCat = category == null ? FacilityCategory.TEMPLE_RELIGIOUS : category;
        var res = facilityRepository.searchAllForAdmin(toPattern(q), filterCat, safeCat,
                PageRequest.of(Math.max(0, page), clampSize(size)));
        return PagedResponse.from(res, res.getContent().stream().map(DirectoryService::toFacilityDto).toList());
    }

    @Transactional
    public FacilityDto createFacility(YatraUserPrincipal admin, UpsertFacilityRequest req) {
        FacilityEntity f = new FacilityEntity();
        applyFacility(f, req);
        f.setCreatedBy(admin.id());
        facilityRepository.save(f);
        auditService.logAction(admin, "FACILITY_CREATED", "FACILITY", f.getId().toString(),
                "Created facility '" + f.getName() + "' (" + f.getCategory() + ")");
        return DirectoryService.toFacilityDto(f);
    }

    @Transactional
    public FacilityDto updateFacility(YatraUserPrincipal admin, Long id, UpsertFacilityRequest req) {
        FacilityEntity f = facilityRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> ApiException.notFound("Facility not found."));
        applyFacility(f, req);
        f.setUpdatedAt(Instant.now());
        facilityRepository.save(f);
        auditService.logAction(admin, "FACILITY_UPDATED", "FACILITY", f.getId().toString(),
                "Updated facility '" + f.getName() + "' -> " + f.getPublicationStatus());
        return DirectoryService.toFacilityDto(f);
    }

    @Transactional
    public FacilityDto setFacilityStatus(YatraUserPrincipal admin, Long id, PublicationStatus status) {
        FacilityEntity f = facilityRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> ApiException.notFound("Facility not found."));
        f.setPublicationStatus(status);
        f.setUpdatedAt(Instant.now());
        facilityRepository.save(f);
        auditService.logAction(admin, "FACILITY_STATUS_" + status.name(), "FACILITY", id.toString(),
                "Changed facility '" + f.getName() + "' status to " + status);
        return DirectoryService.toFacilityDto(f);
    }

    @Transactional
    public void deleteFacility(YatraUserPrincipal admin, Long id) {
        FacilityEntity f = facilityRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> ApiException.notFound("Facility not found."));
        f.setDeletedAt(Instant.now());
        f.setPublicationStatus(PublicationStatus.ARCHIVED);
        facilityRepository.save(f);
        auditService.logAction(admin, "FACILITY_DELETED", "FACILITY", id.toString(),
                "Soft-deleted facility '" + f.getName() + "'");
    }

    // --- Announcements Management ---

    @Transactional(readOnly = true)
    public PagedResponse<AnnouncementDto> listAnnouncementsAdmin(String q, int page, int size) {
        var res = announcementRepository.searchAllForAdmin(toPattern(q), PageRequest.of(Math.max(0, page), clampSize(size)));
        return PagedResponse.from(res, res.getContent().stream().map(DirectoryService::toAnnouncementDto).toList());
    }

    @Transactional
    public AnnouncementDto createAnnouncement(YatraUserPrincipal admin, UpsertAnnouncementRequest req) {
        AnnouncementEntity a = new AnnouncementEntity();
        applyAnnouncement(a, req);
        a.setCreatedBy(admin.id());
        announcementRepository.save(a);
        auditService.logAction(admin, "ANNOUNCEMENT_CREATED", "ANNOUNCEMENT", a.getId().toString(),
                "Created announcement '" + a.getTitle() + "' [" + a.getPublicationStatus() + "]");
        return DirectoryService.toAnnouncementDto(a);
    }

    @Transactional
    public AnnouncementDto updateAnnouncement(YatraUserPrincipal admin, Long id, UpsertAnnouncementRequest req) {
        AnnouncementEntity a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Announcement not found."));
        applyAnnouncement(a, req);
        a.setUpdatedAt(Instant.now());
        announcementRepository.save(a);
        auditService.logAction(admin, "ANNOUNCEMENT_UPDATED", "ANNOUNCEMENT", a.getId().toString(),
                "Updated announcement '" + a.getTitle() + "' -> " + a.getPublicationStatus());
        return DirectoryService.toAnnouncementDto(a);
    }

    @Transactional
    public AnnouncementDto setAnnouncementStatus(YatraUserPrincipal admin, Long id, PublicationStatus status) {
        AnnouncementEntity a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Announcement not found."));
        a.setPublicationStatus(status);
        if (status == PublicationStatus.PUBLISHED && a.getPublicationDate() == null) {
            a.setPublicationDate(Instant.now());
        }
        a.setUpdatedAt(Instant.now());
        announcementRepository.save(a);
        auditService.logAction(admin, "ANNOUNCEMENT_STATUS_" + status.name(), "ANNOUNCEMENT", id.toString(),
                "Changed announcement '" + a.getTitle() + "' status to " + status);
        return DirectoryService.toAnnouncementDto(a);
    }

    @Transactional
    public void deleteAnnouncement(YatraUserPrincipal admin, Long id) {
        AnnouncementEntity a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Announcement not found."));
        announcementRepository.delete(a);
        auditService.logAction(admin, "ANNOUNCEMENT_DELETED", "ANNOUNCEMENT", id.toString(),
                "Deleted announcement '" + a.getTitle() + "'");
    }

    // --- FAQs Management ---

    @Transactional(readOnly = true)
    public PagedResponse<FaqDto> listFaqsAdmin(String q, int page, int size) {
        var res = faqRepository.searchAllForAdmin(toPattern(q), PageRequest.of(Math.max(0, page), clampSize(size)));
        return PagedResponse.from(res, res.getContent().stream().map(DirectoryService::toFaqDto).toList());
    }

    @Transactional
    public FaqDto createFaq(YatraUserPrincipal admin, UpsertFaqRequest req) {
        FaqEntity f = new FaqEntity();
        applyFaq(f, req);
        faqRepository.save(f);
        auditService.logAction(admin, "FAQ_CREATED", "FAQ", f.getId().toString(), "Created FAQ item");
        return DirectoryService.toFaqDto(f);
    }

    @Transactional
    public FaqDto updateFaq(YatraUserPrincipal admin, Long id, UpsertFaqRequest req) {
        FaqEntity f = faqRepository.findById(id).orElseThrow(() -> ApiException.notFound("FAQ not found."));
        applyFaq(f, req);
        f.setUpdatedAt(Instant.now());
        faqRepository.save(f);
        auditService.logAction(admin, "FAQ_UPDATED", "FAQ", id.toString(), "Updated FAQ item");
        return DirectoryService.toFaqDto(f);
    }

    @Transactional
    public void deleteFaq(YatraUserPrincipal admin, Long id) {
        faqRepository.deleteById(id);
        auditService.logAction(admin, "FAQ_DELETED", "FAQ", id.toString(), "Deleted FAQ item");
    }

    // --- Feedback & Content Reports Moderation ---

    @Transactional(readOnly = true)
    public PagedResponse<FeedbackDto> listFeedbackAdmin(FeedbackStatus status, int page, int size) {
        var pageable = PageRequest.of(Math.max(0, page), clampSize(size));
        var res = status == null
                ? feedbackRepository.findAllByOrderByCreatedAtDesc(pageable)
                : feedbackRepository.findByStatusOrderByCreatedAtDesc(status, pageable);
        return PagedResponse.from(res, res.getContent().stream().map(FeedbackAndReportService::toFeedbackDto).toList());
    }

    @Transactional
    public FeedbackDto reviewFeedback(YatraUserPrincipal admin, Long id, ReviewFeedbackRequest req) {
        FeedbackEntity fb = feedbackRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Feedback entry not found."));
        fb.setStatus(req.status());
        fb.setAdminNotes(req.adminNotes());
        fb.setReviewedBy(admin.id());
        fb.setUpdatedAt(Instant.now());
        feedbackRepository.save(fb);
        auditService.logAction(admin, "FEEDBACK_REVIEWED", "FEEDBACK", id.toString(),
                "Reviewed feedback -> " + req.status());
        return FeedbackAndReportService.toFeedbackDto(fb);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ContentReportDto> listReportsAdmin(ReportStatus status, int page, int size) {
        var pageable = PageRequest.of(Math.max(0, page), clampSize(size));
        var res = status == null
                ? reportRepository.findAllByOrderByCreatedAtDesc(pageable)
                : reportRepository.findByStatusOrderByCreatedAtDesc(status, pageable);
        return PagedResponse.from(res, res.getContent().stream().map(FeedbackAndReportService::toReportDto).toList());
    }

    @Transactional
    public ContentReportDto reviewReport(YatraUserPrincipal admin, Long id, ReviewReportRequest req) {
        ContentReportEntity rep = reportRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Content report not found."));
        rep.setStatus(req.status());
        rep.setResolutionNote(req.resolutionNote());
        rep.setReviewedBy(admin.id());
        rep.setReviewedAt(Instant.now());
        reportRepository.save(rep);
        auditService.logAction(admin, "REPORT_REVIEWED", "CONTENT_REPORT", id.toString(),
                "Resolved report on " + rep.getTargetType() + ":" + rep.getTargetId() + " -> " + req.status());
        return FeedbackAndReportService.toReportDto(rep);
    }

    // --- Application Settings & Pilgrimage Events ---

    @Transactional(readOnly = true)
    public List<ApplicationSettingDto> listAllSettings() {
        return settingRepository.findAllByOrderByCategoryAscSettingKeyAsc().stream()
                .map(s -> new ApplicationSettingDto(
                        s.getSettingKey(), s.getSettingValue(), s.getCategory(),
                        s.getDescription(), s.isPublicVisible(), s.getUpdatedAt()))
                .toList();
    }

    @Transactional
    public ApplicationSettingDto updateSetting(YatraUserPrincipal admin, String key, UpdateSettingRequest req) {
        ApplicationSettingEntity s = settingRepository.findById(key)
                .orElseGet(() -> {
                    ApplicationSettingEntity created = new ApplicationSettingEntity();
                    created.setSettingKey(key);
                    created.setCategory("CUSTOM");
                    return created;
                });
        s.setSettingValue(req.settingValue());
        if (req.description() != null) {
            s.setDescription(req.description());
        }
        s.setPublicVisible(req.publicVisible());
        s.setUpdatedBy(admin.id());
        s.setUpdatedAt(Instant.now());
        settingRepository.save(s);

        auditService.logAction(admin, "SETTING_UPDATED", "APPLICATION_SETTING", key,
                "Updated setting " + key);
        return new ApplicationSettingDto(
                s.getSettingKey(), s.getSettingValue(), s.getCategory(),
                s.getDescription(), s.isPublicVisible(), s.getUpdatedAt());
    }

    @Transactional(readOnly = true)
    public List<PilgrimageEventDto> listAllEventsAdmin() {
        return eventRepository.findAll().stream().map(DirectoryService::toEventDto).toList();
    }

    @Transactional
    public PilgrimageEventDto createOrUpdateEvent(YatraUserPrincipal admin, Long idOrNull, UpsertEventRequest req) {
        PilgrimageEventEntity ev = idOrNull == null
                ? new PilgrimageEventEntity()
                : eventRepository.findById(idOrNull).orElseThrow(() -> ApiException.notFound("Event not found."));
        ev.setSlug(req.slug().trim().toLowerCase());
        ev.setName(req.name().trim());
        ev.setRegion(req.region().trim());
        ev.setState(req.state().trim());
        ev.setDescription(req.description().trim());
        ev.setExpectedYear(req.expectedYear());
        ev.setActive(req.active());
        ev.setSampleData(req.sampleData());
        ev.setUpdatedAt(Instant.now());
        eventRepository.save(ev);

        auditService.logAction(admin, "EVENT_SAVED", "PILGRIMAGE_EVENT", ev.getSlug(),
                "Saved pilgrimage event configuration: " + ev.getName());
        return DirectoryService.toEventDto(ev);
    }

    private static void applyDestination(DestinationEntity d, UpsertDestinationRequest req) {
        d.setEventId(req.eventId());
        d.setName(req.name().trim());
        d.setNameHi(req.nameHi());
        d.setNameMr(req.nameMr());
        d.setSummary(req.summary().trim());
        d.setDescription(req.description().trim());
        d.setLocationText(req.locationText().trim());
        d.setCity(req.city().trim());
        d.setLatitude(req.latitude());
        d.setLongitude(req.longitude());
        d.setVisitingNotes(req.visitingNotes());
        d.setAccessibilityNotes(req.accessibilityNotes());
        d.setSourceName(req.sourceName());
        d.setSourceUrl(req.sourceUrl());
        d.setVerificationStatus(req.verificationStatus());
        if (req.verificationStatus() == VerificationStatus.ADMIN_REVIEWED
                || req.verificationStatus() == VerificationStatus.PUBLIC_SOURCE_VERIFIED) {
            d.setLastVerifiedAt(Instant.now());
        }
        d.setPublicationStatus(req.publicationStatus());
        d.setContentLanguage(req.contentLanguage() == null || req.contentLanguage().isBlank() ? "en" : req.contentLanguage());
        d.setSampleData(req.sampleData());
    }

    private static void applyFacility(FacilityEntity f, UpsertFacilityRequest req) {
        f.setDestinationId(req.destinationId());
        f.setName(req.name().trim());
        f.setCategory(req.category());
        f.setDescription(req.description().trim());
        f.setAddressText(req.addressText().trim());
        f.setCity(req.city().trim());
        f.setLatitude(req.latitude());
        f.setLongitude(req.longitude());
        f.setVerifiedContact(req.verifiedContact());
        f.setAccessibilityDetails(req.accessibilityDetails());
        f.setSourceName(req.sourceName());
        f.setSourceUrl(req.sourceUrl());
        f.setVerificationStatus(req.verificationStatus());
        if (req.verificationStatus() == VerificationStatus.ADMIN_REVIEWED
                || req.verificationStatus() == VerificationStatus.PUBLIC_SOURCE_VERIFIED) {
            f.setLastVerifiedAt(Instant.now());
        }
        f.setPublicationStatus(req.publicationStatus());
        f.setSponsored(req.sponsored());
        f.setSponsorshipDisclosure(req.sponsorshipDisclosure());
        f.setContentLanguage(req.contentLanguage() == null || req.contentLanguage().isBlank() ? "en" : req.contentLanguage());
        f.setSampleData(req.sampleData());
    }

    private static void applyAnnouncement(AnnouncementEntity a, UpsertAnnouncementRequest req) {
        a.setTitle(req.title().trim());
        a.setContent(req.content().trim());
        a.setCategory(req.category());
        a.setExpirationDate(req.expirationDate());
        a.setSourceName(req.sourceName().trim());
        a.setSourceUrl(req.sourceUrl());
        a.setVerificationStatus(req.verificationStatus());
        a.setPublicationStatus(req.publicationStatus());
        if (req.publicationStatus() == PublicationStatus.PUBLISHED && a.getPublicationDate() == null) {
            a.setPublicationDate(Instant.now());
        }
        a.setContentLanguage(req.contentLanguage() == null || req.contentLanguage().isBlank() ? "en" : req.contentLanguage());
        a.setSampleData(req.sampleData());
    }

    private static void applyFaq(FaqEntity f, UpsertFaqRequest req) {
        f.setQuestion(req.question().trim());
        f.setAnswer(req.answer().trim());
        f.setCategory(req.category().trim());
        f.setDisplayOrder(req.displayOrder());
        f.setSourceName(req.sourceName());
        f.setVerificationStatus(req.verificationStatus());
        f.setPublicationStatus(req.publicationStatus());
        f.setContentLanguage(req.contentLanguage() == null || req.contentLanguage().isBlank() ? "en" : req.contentLanguage());
        f.setSampleData(req.sampleData());
    }

    private static AdminUserDto toAdminUserDto(UserEntity u) {
        return new AdminUserDto(
                u.getId(), u.getEmail(), u.getDisplayName(), u.getPreferredLanguage(),
                u.isEmailVerified(), u.isActive(),
                u.getRoles().stream().map(RoleEntity::getName).collect(Collectors.toSet()),
                u.getLastLoginAt(), u.getCreatedAt()
        );
    }

    private static String toPattern(String q) {
        return (q == null || q.isBlank()) ? "%" : "%" + q.trim().toLowerCase() + "%";
    }

    private static int clampSize(int size) {
        return Math.min(50, Math.max(1, size));
    }
}
