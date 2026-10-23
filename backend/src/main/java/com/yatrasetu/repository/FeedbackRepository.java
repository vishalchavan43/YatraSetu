package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.FeedbackEntity;
import com.yatrasetu.domain.enums.DomainEnums.FeedbackStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeedbackRepository extends JpaRepository<FeedbackEntity, Long> {
    long countByStatus(FeedbackStatus status);
    Page<FeedbackEntity> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<FeedbackEntity> findByStatusOrderByCreatedAtDesc(FeedbackStatus status, Pageable pageable);
}
