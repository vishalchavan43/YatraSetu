package com.yatrasetu.controller;

import com.yatrasetu.domain.enums.DomainEnums.AnnouncementCategory;
import com.yatrasetu.domain.enums.DomainEnums.FacilityCategory;
import com.yatrasetu.dto.DirectoryDtos.*;
import com.yatrasetu.dto.GroupDtos.PublicSharedGroupSummaryDto;
import com.yatrasetu.dto.PagedResponse;
import com.yatrasetu.service.DirectoryService;
import com.yatrasetu.service.GroupCoordinationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Public Directory & Information")
public class PublicDirectoryController {

    private final DirectoryService directoryService;
    private final GroupCoordinationService groupService;

    public PublicDirectoryController(DirectoryService directoryService, GroupCoordinationService groupService) {
        this.directoryService = directoryService;
        this.groupService = groupService;
    }

    @GetMapping("/meta/status")
    public PlatformStatusDto platformStatus() {
        return directoryService.getPlatformStatus();
    }

    @GetMapping("/events")
    public List<PilgrimageEventDto> listEvents() {
        return directoryService.listActiveEvents();
    }

    @GetMapping("/destinations")
    public PagedResponse<DestinationDto> searchDestinations(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String city,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return directoryService.searchDestinations(q, city, page, size);
    }

    @GetMapping("/destinations/{slug}")
    public DestinationDetailDto getDestinationBySlug(@PathVariable String slug) {
        return directoryService.getDestinationBySlug(slug);
    }

    @GetMapping("/facilities")
    public PagedResponse<FacilityDto> searchFacilities(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) FacilityCategory category,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Long destinationId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size) {
        return directoryService.searchFacilities(q, category, city, destinationId, page, size);
    }

    @GetMapping("/announcements")
    public PagedResponse<AnnouncementDto> searchAnnouncements(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) AnnouncementCategory category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return directoryService.searchAnnouncements(q, category, page, size);
    }

    @GetMapping("/faqs")
    public List<FaqDto> searchFaqs(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category) {
        return directoryService.searchFaqs(q, category);
    }

    @GetMapping("/search")
    public GlobalSearchResponse globalSearch(@RequestParam(required = false) String q) {
        return directoryService.globalSearch(q);
    }

    @GetMapping("/public/shared-groups/{shareSlug}")
    public PublicSharedGroupSummaryDto getPublicSharedGroup(@PathVariable String shareSlug) {
        return groupService.getPublicSharedSummary(shareSlug);
    }
}
