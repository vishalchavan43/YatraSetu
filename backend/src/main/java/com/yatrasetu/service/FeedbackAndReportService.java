package com.yatrasetu.service;

import com.yatrasetu.domain.entity.ContentReportEntity;
import com.yatrasetu.domain.entity.FeedbackEntity;
import com.yatrasetu.domain.enums.DomainEnums.FeedbackStatus;
import com.yatrasetu.domain.enums.DomainEnums.ReportStatus;
import com.yatrasetu.dto.AdminAndSupportDtos.*;
import com.yatrasetu.repository.ContentReportRepository;
import com.yatrasetu.repository.FeedbackRepository;
import com.yatrasetu.security.SlidingWindowRateLimiter;
import com.yatrasetu.security.YatraUserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FeedbackAndReportService {

    private final FeedbackRepository feedbackRepository;
    private final ContentReportRepository reportRepository;
    private final AuditAndAnalyticsService auditService;
    private final SlidingWindowRateLimiter rateLimiter;

    public FeedbackAndReportService(
            FeedbackRepository feedbackRepository,
            ContentReportRepository reportRepository,
            AuditAndAnalyticsService auditService,
            SlidingWindowRateLimiter rateLimiter) {
        this.feedbackRepository = feedbackRepository;
        this.reportRepository = reportRepository;
        this.auditService = auditService;
        this.rateLimiter = rateLimiter;
    }

    @Transactional
    public FeedbackDto submitFeedback(YatraUserPrincipal optionalPrincipal, SubmitFeedbackRequest req, String clientKey) {
        rateLimiter.checkOrThrow("feedback:" + clientKey, 12,
                "Too many feedback submissions in a short period. Please wait a minute.");

        FeedbackEntity entity = new FeedbackEntity();
        if (optionalPrincipal != null) {
            entity.setUserId(optionalPrincipal.id());
            entity.setEmail(optionalPrincipal.email());
            entity.setName(optionalPrincipal.displayName());
        } else {
            entity.setName(req.name() == null || req.name().isBlank() ? "Guest Pilgrim" : req.name().trim());
            entity.setEmail(req.email() == null || req.email().isBlank() ? null : req.email().trim());
        }
        entity.setCategory(req.category());
        entity.setSubject(req.subject().trim());
        entity.setMessage(req.message().trim());
        entity.setPagePath(req.pagePath());
        entity.setStatus(FeedbackStatus.OPEN);
        feedbackRepository.save(entity);

        auditService.recordEvent("FEEDBACK_SUBMITTED", optionalPrincipal == null ? "GUEST" : "ROLE_PILGRIM", req.category().name());
        return toFeedbackDto(entity);
    }

    @Transactional
    public ContentReportDto submitReport(YatraUserPrincipal optionalPrincipal, SubmitReportRequest req, String clientKey) {
        rateLimiter.checkOrThrow("report:" + clientKey, 12,
                "Too many reports submitted in a short period. Please wait a minute.");

        ContentReportEntity entity = new ContentReportEntity();
        if (optionalPrincipal != null) {
            entity.setReporterUserId(optionalPrincipal.id());
            entity.setReporterEmail(optionalPrincipal.email());
        } else if (req.reporterEmail() != null && !req.reporterEmail().isBlank()) {
            entity.setReporterEmail(req.reporterEmail().trim());
        }
        entity.setTargetType(req.targetType());
        entity.setTargetId(req.targetId().trim());
        entity.setTargetLabel(req.targetLabel() == null ? null : req.targetLabel().trim());
        entity.setReason(req.reason());
        entity.setDetails(req.details().trim());
        entity.setStatus(ReportStatus.PENDING);
        reportRepository.save(entity);

        auditService.recordEvent("REPORT_SUBMITTED", optionalPrincipal == null ? "GUEST" : "ROLE_PILGRIM", req.reason().name());
        return toReportDto(entity);
    }

    public static FeedbackDto toFeedbackDto(FeedbackEntity e) {
        return new FeedbackDto(
                e.getId(), e.getUserId(), e.getName(), e.getEmail(), e.getCategory(),
                e.getSubject(), e.getMessage(), e.getPagePath(), e.getStatus(),
                e.getAdminNotes(), e.getCreatedAt(), e.getUpdatedAt()
        );
    }

    public static ContentReportDto toReportDto(ContentReportEntity r) {
        return new ContentReportDto(
                r.getId(), r.getReporterUserId(), r.getReporterEmail(),
                r.getTargetType(), r.getTargetId(), r.getTargetLabel(),
                r.getReason(), r.getDetails(), r.getStatus(),
                r.getResolutionNote(), r.getReviewedAt(), r.getCreatedAt()
        );
    }
}
