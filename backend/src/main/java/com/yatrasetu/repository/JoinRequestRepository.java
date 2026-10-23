package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.JoinRequestEntity;
import com.yatrasetu.domain.enums.DomainEnums.JoinRequestStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JoinRequestRepository extends JpaRepository<JoinRequestEntity, Long> {
    Optional<JoinRequestEntity> findByGroupIdAndUserIdAndStatus(UUID groupId, UUID userId, JoinRequestStatus status);
    List<JoinRequestEntity> findByGroupIdOrderByCreatedAtDesc(UUID groupId);
    List<JoinRequestEntity> findByUserIdOrderByCreatedAtDesc(UUID userId);
    long countByGroupIdAndStatus(UUID groupId, JoinRequestStatus status);
}
