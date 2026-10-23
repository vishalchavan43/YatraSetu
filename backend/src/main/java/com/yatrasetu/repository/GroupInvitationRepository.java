package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.GroupInvitationEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GroupInvitationRepository extends JpaRepository<GroupInvitationEntity, UUID> {
    Optional<GroupInvitationEntity> findByInviteCodeIgnoreCase(String inviteCode);
    Optional<GroupInvitationEntity> findByInviteToken(String inviteToken);
    List<GroupInvitationEntity> findByGroupIdOrderByCreatedAtDesc(UUID groupId);
}
