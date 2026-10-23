package com.yatrasetu.controller;

import com.yatrasetu.dto.AdminAndSupportDtos.*;
import com.yatrasetu.dto.PagedResponse;
import com.yatrasetu.security.YatraUserPrincipal;
import com.yatrasetu.service.FeedbackAndReportService;
import com.yatrasetu.service.NotificationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Notifications, Feedback & Reporting")
public class NotificationAndSupportController {

    private final NotificationService notificationService;
    private final FeedbackAndReportService feedbackService;

    public NotificationAndSupportController(
            NotificationService notificationService,
            FeedbackAndReportService feedbackService) {
        this.notificationService = notificationService;
        this.feedbackService = feedbackService;
    }

    @GetMapping("/notifications")
    public PagedResponse<NotificationDto> listNotifications(
            @RequestParam(defaultValue = "false") boolean unreadOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return notificationService.listNotifications(YatraUserPrincipal.requireCurrent().id(), unreadOnly, page, size);
    }

    @GetMapping("/notifications/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", notificationService.countUnread(YatraUserPrincipal.requireCurrent().id()));
    }

    @PostMapping("/notifications/{id}/read")
    public NotificationDto markRead(@PathVariable Long id) {
        return notificationService.markRead(YatraUserPrincipal.requireCurrent().id(), id);
    }

    @PostMapping("/notifications/read-all")
    public Map<String, Integer> markAllRead() {
        int updated = notificationService.markAllRead(YatraUserPrincipal.requireCurrent().id());
        return Map.of("updated", updated);
    }

    @GetMapping("/notifications/preferences")
    public NotificationPreferenceDto getPreferences() {
        return notificationService.getPreferences(YatraUserPrincipal.requireCurrent().id());
    }

    @PutMapping("/notifications/preferences")
    public NotificationPreferenceDto updatePreferences(@Valid @RequestBody NotificationPreferenceDto req) {
        return notificationService.updatePreferences(YatraUserPrincipal.requireCurrent().id(), req);
    }

    @PostMapping("/feedback")
    @ResponseStatus(HttpStatus.CREATED)
    public FeedbackDto submitFeedback(@Valid @RequestBody SubmitFeedbackRequest req, HttpServletRequest httpReq) {
        String ip = httpReq.getRemoteAddr() == null ? "local" : httpReq.getRemoteAddr();
        return feedbackService.submitFeedback(YatraUserPrincipal.optionalCurrent(), req, ip);
    }

    @PostMapping("/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public ContentReportDto submitReport(@Valid @RequestBody SubmitReportRequest req, HttpServletRequest httpReq) {
        String ip = httpReq.getRemoteAddr() == null ? "local" : httpReq.getRemoteAddr();
        return feedbackService.submitReport(YatraUserPrincipal.optionalCurrent(), req, ip);
    }
}
