package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.UserPlanEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserPlanRepository extends JpaRepository<UserPlanEntity, Long> {
    List<UserPlanEntity> findByUserIdOrderByArrivalDateAscCreatedAtDesc(UUID userId);
    Optional<UserPlanEntity> findByIdAndUserId(Long id, UUID userId);
}
