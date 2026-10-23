package com.yatrasetu.service;

import com.yatrasetu.domain.entity.AnalyticsEventEntity;
import com.yatrasetu.domain.entity.AuditLogEntity;
import com.yatrasetu.dto.AdminAndSupportDtos.AuditLogDto;
import com.yatrasetu.dto.PagedResponse;
import com.yatrasetu.repository.AnalyticsEventRepository;
import com.yatrasetu.repository.AuditLogRepository;
import com.yatrasetu.security.YatraUserPrincipal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditAndAnalyticsService {

    private final AuditLogRepository auditLogRepository;
    private final AnalyticsEventRepository analyticsEventRepository;

    public AuditAndAnalyticsService(
            AuditLogRepository auditLogRepository,
            AnalyticsEventRepository analyticsEventRepository) {
        this.auditLogRepository = auditLogRepository;
        this.analyticsEventRepository = analyticsEventRepository;
    }

    @Transactional
    public void logAction(YatraUserPrincipal actor, String action, String entityType, String entityId, String summary) {
        AuditLogEntity log = new AuditLogEntity();
        if (actor != null) {
            log.setActorUserId(actor.id());
            log.setActorEmail(actor.email());
        }
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setSummary(summary.length() > 500 ? summary.substring(0, 500) : summary);
        auditLogRepository.save(log);
    }

    @Transactional
    public void logSystemOrUserAction(UUID userId, String actorEmail, String action, String entityType, String entityId, String summary) {
        AuditLogEntity log = new AuditLogEntity();
        log.setActorUserId(userId);
        log.setActorEmail(actorEmail);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setSummary(summary.length() > 500 ? summary.substring(0, 500) : summary);
        auditLogRepository.save(log);
    }

    @Transactional
    public void recordEvent(String eventType, String actorRole, String metadataCategory) {
        AnalyticsEventEntity event = new AnalyticsEventEntity();
        event.setEventType(eventType);
        event.setActorRole(actorRole);
        event.setMetadataCategory(metadataCategory);
        analyticsEventRepository.save(event);
    }

    @Transactional(readOnly = true)
    public Map<String, Long> aggregateCounts() {
        Map<String, Long> map = new LinkedHashMap<>();
        for (Object[] row : analyticsEventRepository.countGroupedByEventType()) {
            map.put((String) row[0], (Long) row[1]);
        }
        return map;
    }

    @Transactional(readOnly = true)
    public PagedResponse<AuditLogDto> searchAuditLogs(String q, int page, int size) {
        String pattern = (q == null || q.isBlank()) ? "%" : "%" + q.trim().toLowerCase() + "%";
        var res = auditLogRepository.searchLogs(pattern, PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size))));
        List<AuditLogDto> items = res.getContent().stream().map(AuditAndAnalyticsService::toDto).toList();
        return PagedResponse.from(res, items);
    }

    @Transactional(readOnly = true)
    public List<AuditLogDto> recentAuditLogs(int limit) {
        return auditLogRepository.searchLogs("%", PageRequest.of(0, limit))
                .getContent().stream().map(AuditAndAnalyticsService::toDto).toList();
    }

    public static AuditLogDto toDto(AuditLogEntity e) {
        return new AuditLogDto(
                e.getId(),
                e.getActorUserId(),
                e.getActorEmail(),
                e.getAction(),
                e.getEntityType(),
                e.getEntityId(),
                e.getSummary(),
                e.getCreatedAt()
        );
    }
}
