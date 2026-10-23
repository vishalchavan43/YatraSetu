package com.yatrasetu.domain.entity;

import com.yatrasetu.domain.enums.DomainEnums.ConfirmationStatus;
import com.yatrasetu.domain.enums.DomainEnums.MemberRole;
import com.yatrasetu.domain.enums.DomainEnums.ParticipationStatus;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "group_memberships")
public class GroupMembershipEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "group_id", nullable = false)
    private UUID groupId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private MemberRole role = MemberRole.PARTICIPANT;

    @Enumerated(EnumType.STRING)
    @Column(name = "participation_status", nullable = false, length = 30)
    private ParticipationStatus participationStatus = ParticipationStatus.JOINED;

    @Enumerated(EnumType.STRING)
    @Column(name = "confirmation_status", nullable = false, length = 30)
    private ConfirmationStatus confirmationStatus = ConfirmationStatus.PENDING;

    @Column(name = "accompanying_family_count", nullable = false)
    private int accompanyingFamilyCount = 0;

    @Column(name = "emergency_contact_shared", nullable = false)
    private boolean emergencyContactShared = false;

    @Column(name = "joined_at", nullable = false)
    private Instant joinedAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public UUID getGroupId() { return groupId; }
    public void setGroupId(UUID groupId) { this.groupId = groupId; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public MemberRole getRole() { return role; }
    public void setRole(MemberRole role) { this.role = role; }
    public ParticipationStatus getParticipationStatus() { return participationStatus; }
    public void setParticipationStatus(ParticipationStatus participationStatus) { this.participationStatus = participationStatus; }
    public ConfirmationStatus getConfirmationStatus() { return confirmationStatus; }
    public void setConfirmationStatus(ConfirmationStatus confirmationStatus) { this.confirmationStatus = confirmationStatus; }
    public int getAccompanyingFamilyCount() { return accompanyingFamilyCount; }
    public void setAccompanyingFamilyCount(int accompanyingFamilyCount) { this.accompanyingFamilyCount = accompanyingFamilyCount; }
    public boolean isEmergencyContactShared() { return emergencyContactShared; }
    public void setEmergencyContactShared(boolean emergencyContactShared) { this.emergencyContactShared = emergencyContactShared; }
    public Instant getJoinedAt() { return joinedAt; }
    public void setJoinedAt(Instant joinedAt) { this.joinedAt = joinedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
