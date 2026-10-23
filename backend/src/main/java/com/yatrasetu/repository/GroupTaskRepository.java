package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.GroupTaskEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GroupTaskRepository extends JpaRepository<GroupTaskEntity, Long> {
    List<GroupTaskEntity> findByGroupIdOrderByCompletedAscDueDateAscCreatedAtAsc(UUID groupId);
    Optional<GroupTaskEntity> findByIdAndGroupId(Long id, UUID groupId);
    long countByGroupIdAndCompletedFalse(UUID groupId);
}
