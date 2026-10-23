package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.ContentReportEntity;
import com.yatrasetu.domain.enums.DomainEnums.ReportStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContentReportRepository extends JpaRepository<ContentReportEntity, Long> {
    long countByStatus(ReportStatus status);
    Page<ContentReportEntity> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<ContentReportEntity> findByStatusOrderByCreatedAtDesc(ReportStatus status, Pageable pageable);
}
