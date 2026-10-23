package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.ChecklistItemEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChecklistItemRepository extends JpaRepository<ChecklistItemEntity, Long> {
    List<ChecklistItemEntity> findByUserIdOrderByCompletedAscSortOrderAscCreatedAtAsc(UUID userId);
    Optional<ChecklistItemEntity> findByIdAndUserId(Long id, UUID userId);
    boolean existsByUserIdAndDefaultTemplateTrue(UUID userId);
}
