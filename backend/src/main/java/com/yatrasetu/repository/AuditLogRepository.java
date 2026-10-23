package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.AuditLogEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuditLogRepository extends JpaRepository<AuditLogEntity, Long> {
    @Query("""
           SELECT a FROM AuditLogEntity a
           WHERE LOWER(a.action) LIKE :pattern
              OR LOWER(a.entityType) LIKE :pattern
              OR LOWER(a.summary) LIKE :pattern
              OR LOWER(COALESCE(a.actorEmail, '')) LIKE :pattern
           ORDER BY a.createdAt DESC
           """)
    Page<AuditLogEntity> searchLogs(@Param("pattern") String pattern, Pageable pageable);
}
