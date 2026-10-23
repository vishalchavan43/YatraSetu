package com.yatrasetu.service;

import com.yatrasetu.config.YatraSetuProperties;
import com.yatrasetu.domain.entity.*;
import com.yatrasetu.domain.enums.DomainEnums.*;
import com.yatrasetu.dto.DirectoryDtos.*;
import com.yatrasetu.dto.PagedResponse;
import com.yatrasetu.exception.ApiException;
import com.yatrasetu.repository.*;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class DirectoryService {

    private final PilgrimageEventRepository eventRepository;
    private final DestinationRepository destinationRepository;
    private final FacilityRepository facilityRepository;
    private final AnnouncementRepository announcementRepository;
    private final FaqRepository faqRepository;
    private final ApplicationSettingRepository settingRepository;
    private final NotificationService notificationService;
    private final YatraSetuProperties props;

    public DirectoryService(
            PilgrimageEventRepository eventRepository,
            DestinationRepository destinationRepository,
            FacilityRepository facilityRepository,
            AnnouncementRepository announcementRepository,
            FaqRepository faqRepository,
            ApplicationSettingRepository settingRepository,
            NotificationService notificationService,
            YatraSetuProperties props) {
        this.eventRepository = eventRepository;
        this.destinationRepository = destinationRepository;
        this.facilityRepository = facilityRepository;
        this.announcementRepository = announcementRepository;
        this.faqRepository = faqRepository;
        this.settingRepository = settingRepository;
        this.notificationService = notificationService;
        this.props = props;
    }

    public PlatformStatusDto getPlatformStatus() {
        List<PilgrimageEventDto> events = eventRepository.findByActiveTrueOrderByExpectedYearAscNameAsc()
                .stream().map(DirectoryService::toEventDto).toList();
        Map<String, String> settings = new LinkedHashMap<>();
        for (ApplicationSettingEntity s : settingRepository.findByPublicVisibleTrueOrderBySettingKeyAsc()) {
            settings.put(s.getSettingKey(), s.getSettingValue());
        }
        return new PlatformStatusDto(
                props.environment(),
                notificationService.isSmtpConfigured(),
                props.seedSampleData(),
                events,
                settings
        );
    }

    public List<PilgrimageEventDto> listActiveEvents() {
        return eventRepository.findByActiveTrueOrderByExpectedYearAscNameAsc()
                .stream().map(DirectoryService::toEventDto).toList();
    }

    public PagedResponse<DestinationDto> searchDestinations(String q, String city, int page, int size) {
        String pattern = toPattern(q);
        String cityNorm = (city == null || city.isBlank()) ? "" : city.trim().toLowerCase();
        var res = destinationRepository.searchPublished(pattern, cityNorm, PageRequest.of(Math.max(0, page), clampSize(size)));
        return PagedResponse.from(res, res.getContent().stream().map(DirectoryService::toDestinationDto).toList());
    }

    public DestinationDetailDto getDestinationBySlug(String slug) {
        DestinationEntity dest = destinationRepository.findBySlugAndDeletedAtIsNull(slug)
                .filter(d -> d.getPublicationStatus() == PublicationStatus.PUBLISHED)
                .orElseThrow(() -> ApiException.notFound("Destination not found."));
        List<FacilityDto> nearby = facilityRepository
                .findByDestinationIdAndPublicationStatusAndDeletedAtIsNullOrderByCategoryAscNameAsc(dest.getId(), PublicationStatus.PUBLISHED)
                .stream().map(DirectoryService::toFacilityDto).toList();
        return new DestinationDetailDto(toDestinationDto(dest), nearby);
    }

    public PagedResponse<FacilityDto> searchFacilities(String q, FacilityCategory category, String city, Long destinationId, int page, int size) {
        String pattern = toPattern(q);
        String cityNorm = (city == null || city.isBlank()) ? "" : city.trim().toLowerCase();
        boolean filterCat = category != null;
        FacilityCategory safeCat = category == null ? FacilityCategory.TEMPLE_RELIGIOUS : category;
        long destIdOrMinusOne = destinationId == null ? -1L : destinationId;
        var res = facilityRepository.searchPublished(pattern, filterCat, safeCat, cityNorm, destIdOrMinusOne,
                PageRequest.of(Math.max(0, page), clampSize(size)));
        return PagedResponse.from(res, res.getContent().stream().map(DirectoryService::toFacilityDto).toList());
    }

    public PagedResponse<AnnouncementDto> searchAnnouncements(String q, AnnouncementCategory category, int page, int size) {
        String pattern = toPattern(q);
        boolean filterCat = category != null;
        AnnouncementCategory safeCat = category == null ? AnnouncementCategory.GENERAL_INFORMATION : category;
        var res = announcementRepository.searchPublishedActive(pattern, filterCat, safeCat, Instant.now(),
                PageRequest.of(Math.max(0, page), clampSize(size)));
        return PagedResponse.from(res, res.getContent().stream().map(DirectoryService::toAnnouncementDto).toList());
    }

    public List<FaqDto> searchFaqs(String q, String category) {
        String pattern = toPattern(q);
        String catNorm = (category == null || category.isBlank()) ? "" : category.trim().toLowerCase();
        return faqRepository.searchPublished(pattern, catNorm)
                .stream().map(DirectoryService::toFaqDto).toList();
    }

    public GlobalSearchResponse globalSearch(String q) {
        String pattern = toPattern(q);
        var pageable = PageRequest.of(0, 6);
        var destinations = destinationRepository.searchPublished(pattern, "", pageable)
                .getContent().stream().map(DirectoryService::toDestinationDto).toList();
        var facilities = facilityRepository.searchPublished(pattern, false, FacilityCategory.TEMPLE_RELIGIOUS, "", -1L, pageable)
                .getContent().stream().map(DirectoryService::toFacilityDto).toList();
        var announcements = announcementRepository.searchPublishedActive(pattern, false, AnnouncementCategory.GENERAL_INFORMATION, Instant.now(), pageable)
                .getContent().stream().map(DirectoryService::toAnnouncementDto).toList();
        var faqs = faqRepository.searchPublished(pattern, "").stream().limit(6).map(DirectoryService::toFaqDto).toList();
        return new GlobalSearchResponse(q == null ? "" : q.trim(), destinations, facilities, announcements, faqs);
    }

    private static String toPattern(String q) {
        return (q == null || q.isBlank()) ? "%" : "%" + q.trim().toLowerCase() + "%";
    }

    private static int clampSize(int size) {
        return Math.min(50, Math.max(1, size));
    }

    public static PilgrimageEventDto toEventDto(PilgrimageEventEntity e) {
        return new PilgrimageEventDto(
                e.getId(), e.getSlug(), e.getName(), e.getRegion(), e.getState(),
                e.getDescription(), e.getExpectedYear(), e.isActive(), e.isSampleData());
    }

    public static DestinationDto toDestinationDto(DestinationEntity d) {
        return new DestinationDto(
                d.getId(), d.getEventId(), d.getSlug(), d.getName(), d.getNameHi(), d.getNameMr(),
                d.getSummary(), d.getDescription(), d.getLocationText(), d.getCity(),
                d.getLatitude(), d.getLongitude(), d.getVisitingNotes(), d.getAccessibilityNotes(),
                d.getSourceName(), d.getSourceUrl(), d.getVerificationStatus(), d.getLastVerifiedAt(),
                d.getPublicationStatus(), d.getContentLanguage(), d.isSampleData(), d.getUpdatedAt());
    }

    public static FacilityDto toFacilityDto(FacilityEntity f) {
        return new FacilityDto(
                f.getId(), f.getDestinationId(), f.getName(), f.getCategory(), f.getDescription(),
                f.getAddressText(), f.getCity(), f.getLatitude(), f.getLongitude(),
                f.getVerifiedContact(), f.getAccessibilityDetails(), f.getSourceName(), f.getSourceUrl(),
                f.getVerificationStatus(), f.getLastVerifiedAt(), f.getPublicationStatus(),
                f.isSponsored(), f.getSponsorshipDisclosure(), f.getContentLanguage(),
                f.isSampleData(), f.getUpdatedAt());
    }

    public static AnnouncementDto toAnnouncementDto(AnnouncementEntity a) {
        return new AnnouncementDto(
                a.getId(), a.getTitle(), a.getContent(), a.getCategory(),
                a.getPublicationDate(), a.getExpirationDate(), a.getSourceName(), a.getSourceUrl(),
                a.getVerificationStatus(), a.getPublicationStatus(), a.getContentLanguage(),
                a.isSampleData(), a.getUpdatedAt());
    }

    public static FaqDto toFaqDto(FaqEntity f) {
        return new FaqDto(
                f.getId(), f.getQuestion(), f.getAnswer(), f.getCategory(), f.getDisplayOrder(),
                f.getSourceName(), f.getVerificationStatus(), f.getPublicationStatus(),
                f.getContentLanguage(), f.isSampleData(), f.getUpdatedAt());
    }
}
