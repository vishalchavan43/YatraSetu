package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.GroupMembershipEntity;
import com.yatrasetu.domain.enums.DomainEnums.MemberRole;
import com.yatrasetu.domain.enums.DomainEnums.ParticipationStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GroupMembershipRepository extends JpaRepository<GroupMembershipEntity, Long> {
    Optional<GroupMembershipEntity> findByGroupIdAndUserId(UUID groupId, UUID userId);
    List<GroupMembershipEntity> findByUserIdAndParticipationStatusOrderByJoinedAtDesc(UUID userId, ParticipationStatus status);
    List<GroupMembershipEntity> findByGroupIdAndParticipationStatusOrderByRoleAscJoinedAtAsc(UUID groupId, ParticipationStatus status);
    long countByGroupIdAndParticipationStatus(UUID groupId, ParticipationStatus status);
    long countByGroupIdAndRoleAndParticipationStatus(UUID groupId, MemberRole role, ParticipationStatus status);
}
