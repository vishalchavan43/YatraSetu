package com.yatrasetu.service;

import com.yatrasetu.config.YatraSetuProperties;
import com.yatrasetu.domain.entity.*;
import com.yatrasetu.domain.enums.DomainEnums.*;
import com.yatrasetu.dto.GroupDtos.*;
import com.yatrasetu.exception.ApiException;
import com.yatrasetu.repository.*;
import com.yatrasetu.security.SlidingWindowRateLimiter;
import com.yatrasetu.security.TokenHashUtil;
import com.yatrasetu.security.YatraUserPrincipal;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GroupCoordinationService {

    private final PilgrimageGroupRepository groupRepository;
    private final GroupMembershipRepository membershipRepository;
    private final GroupInvitationRepository invitationRepository;
    private final JoinRequestRepository joinRequestRepository;
    private final ItineraryItemRepository itineraryRepository;
    private final GroupTaskRepository taskRepository;
    private final MeetingPointRepository meetingPointRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final RoleRepository roleRepository;
    private final NotificationService notificationService;
    private final AuditAndAnalyticsService auditService;
    private final SlidingWindowRateLimiter rateLimiter;
    private final YatraSetuProperties props;

    public GroupCoordinationService(
            PilgrimageGroupRepository groupRepository,
            GroupMembershipRepository membershipRepository,
            GroupInvitationRepository invitationRepository,
            JoinRequestRepository joinRequestRepository,
            ItineraryItemRepository itineraryRepository,
            GroupTaskRepository taskRepository,
            MeetingPointRepository meetingPointRepository,
            UserRepository userRepository,
            UserProfileRepository profileRepository,
            RoleRepository roleRepository,
            NotificationService notificationService,
            AuditAndAnalyticsService auditService,
            SlidingWindowRateLimiter rateLimiter,
            YatraSetuProperties props) {
        this.groupRepository = groupRepository;
        this.membershipRepository = membershipRepository;
        this.invitationRepository = invitationRepository;
        this.joinRequestRepository = joinRequestRepository;
        this.itineraryRepository = itineraryRepository;
        this.taskRepository = taskRepository;
        this.meetingPointRepository = meetingPointRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.roleRepository = roleRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
        this.rateLimiter = rateLimiter;
        this.props = props;
    }

    @Transactional
    public GroupSummaryDto createGroup(YatraUserPrincipal principal, CreateGroupRequest req) {
        validateDates(req.arrivalDate(), req.departureDate());

        PilgrimageGroupEntity group = new PilgrimageGroupEntity();
        group.setId(UUID.randomUUID());
        group.setName(req.name().trim());
        group.setDescription(trimToNull(req.description()));
        group.setDestinationId(req.destinationId());
        group.setDestinationLabel(req.destinationLabel().trim());
        group.setArrivalDate(req.arrivalDate());
        group.setDepartureDate(req.departureDate());
        group.setPreferredLanguage(req.preferredLanguage() == null ? "en" : req.preferredLanguage());
        group.setVisibility(req.visibility());
        group.setJoinApprovalRequired(req.joinApprovalRequired());
        group.setOrganizerContactPreference(trimToNull(req.organizerContactPreference()));
        group.setTravelNotes(trimToNull(req.travelNotes()));
        group.setMaxMembers(req.maxMembers() == null ? 50 : req.maxMembers());
        group.setShareSlug(TokenHashUtil.randomUrlSafeToken(16));
        group.setShareEnabled(req.visibility() == GroupVisibility.SHAREABLE_SUMMARY);
        group.setStatus(GroupStatus.ACTIVE);
        group.setModerationStatus(ModerationStatus.NORMAL);
        group.setCreatedBy(principal.id());
        groupRepository.save(group);

        // Creator automatically joins as ORGANIZER + CONFIRMED
        GroupMembershipEntity creatorMembership = new GroupMembershipEntity();
        creatorMembership.setGroupId(group.getId());
        creatorMembership.setUserId(principal.id());
        creatorMembership.setRole(MemberRole.ORGANIZER);
        creatorMembership.setParticipationStatus(ParticipationStatus.JOINED);
        creatorMembership.setConfirmationStatus(ConfirmationStatus.CONFIRMED);
        membershipRepository.save(creatorMembership);

        // Grant platform ROLE_ORGANIZER badge if not already assigned
        userRepository.findById(principal.id()).ifPresent(user -> {
            roleRepository.findByName("ROLE_ORGANIZER").ifPresent(orgRole -> {
                if (user.getRoles().add(orgRole)) {
                    userRepository.save(user);
                }
            });
        });

        // Generate default secure invitation automatically
        createInvitationEntity(group.getId(), principal.id(), "Primary Group Invite", null, 24 * 30);

        auditService.recordEvent("GROUP_CREATED", "ROLE_ORGANIZER", group.getDestinationLabel());
        auditService.logAction(principal, "GROUP_CREATED", "GROUP", group.getId().toString(),
                "Created pilgrimage group: " + group.getName());

        return toGroupSummaryDto(group, creatorMembership);
    }

    @Transactional(readOnly = true)
    public List<GroupSummaryDto> listMyGroups(UUID userId) {
        List<GroupMembershipEntity> memberships = membershipRepository
                .findByUserIdAndParticipationStatusOrderByJoinedAtDesc(userId, ParticipationStatus.JOINED);
        List<GroupSummaryDto> result = new ArrayList<>();
        for (GroupMembershipEntity m : memberships) {
            groupRepository.findByIdAndDeletedAtIsNull(m.getGroupId()).ifPresent(g -> {
                if (g.getModerationStatus() != ModerationStatus.SUSPENDED) {
                    result.add(toGroupSummaryDto(g, m));
                }
            });
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<GroupSummaryDto> listOrganizerGroups(UUID userId) {
        return listMyGroups(userId).stream()
                .filter(g -> g.myRole() == MemberRole.ORGANIZER)
                .toList();
    }

    @Transactional(readOnly = true)
    public GroupSummaryDto getGroupDetail(UUID userId, UUID groupId) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        GroupMembershipEntity myMembership = requireActiveMembership(groupId, userId);
        return toGroupSummaryDto(group, myMembership);
    }

    @Transactional
    public GroupSummaryDto updateGroup(YatraUserPrincipal principal, UUID groupId, UpdateGroupRequest req) {
        validateDates(req.arrivalDate(), req.departureDate());
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        GroupMembershipEntity myMembership = requireOrganizerMembership(groupId, principal.id());

        group.setName(req.name().trim());
        group.setDescription(trimToNull(req.description()));
        group.setDestinationId(req.destinationId());
        group.setDestinationLabel(req.destinationLabel().trim());
        group.setArrivalDate(req.arrivalDate());
        group.setDepartureDate(req.departureDate());
        group.setPreferredLanguage(req.preferredLanguage() == null ? "en" : req.preferredLanguage());
        group.setVisibility(req.visibility());
        group.setJoinApprovalRequired(req.joinApprovalRequired());
        group.setOrganizerContactPreference(trimToNull(req.organizerContactPreference()));
        group.setTravelNotes(trimToNull(req.travelNotes()));
        group.setMaxMembers(req.maxMembers());
        if (req.visibility() == GroupVisibility.SHAREABLE_SUMMARY) {
            group.setShareEnabled(true);
        }
        group.setUpdatedAt(Instant.now());
        groupRepository.save(group);

        notifyAllGroupMembersExcept(groupId, principal.id(), NotificationType.GROUP_UPDATE,
                "Group details updated: " + group.getName(),
                principal.displayName() + " updated travel dates, notes, or coordination settings.",
                "/groups/" + groupId);

        auditService.logAction(principal, "GROUP_UPDATED", "GROUP", groupId.toString(),
                "Updated group settings for " + group.getName());
        return toGroupSummaryDto(group, myMembership);
    }

    @Transactional
    public GroupSummaryDto updateShareSettings(YatraUserPrincipal principal, UUID groupId, ShareSettingsRequest req) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        GroupMembershipEntity myMembership = requireOrganizerMembership(groupId, principal.id());

        group.setShareEnabled(req.shareEnabled());
        if (group.getShareSlug() == null || req.regenerateSlug()) {
            group.setShareSlug(TokenHashUtil.randomUrlSafeToken(16));
        }
        group.setVisibility(req.shareEnabled() ? GroupVisibility.SHAREABLE_SUMMARY : GroupVisibility.PRIVATE);
        group.setUpdatedAt(Instant.now());
        groupRepository.save(group);

        auditService.logAction(principal, "GROUP_SHARE_UPDATED", "GROUP", groupId.toString(),
                "Shareable summary set to enabled=" + req.shareEnabled());
        return toGroupSummaryDto(group, myMembership);
    }

    @Transactional
    public GroupSummaryDto changeGroupStatus(YatraUserPrincipal principal, UUID groupId, GroupStatus newStatus) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        GroupMembershipEntity myMembership = requireOrganizerMembership(groupId, principal.id());
        group.setStatus(newStatus);
        group.setUpdatedAt(Instant.now());
        groupRepository.save(group);

        auditService.logAction(principal, "GROUP_STATUS_CHANGED", "GROUP", groupId.toString(),
                "Changed group status to " + newStatus);
        return toGroupSummaryDto(group, myMembership);
    }

    @Transactional
    public void softDeleteGroup(YatraUserPrincipal principal, UUID groupId) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        group.setDeletedAt(Instant.now());
        group.setShareEnabled(false);
        group.setStatus(GroupStatus.ARCHIVED);
        groupRepository.save(group);

        auditService.logAction(principal, "GROUP_DELETED", "GROUP", groupId.toString(),
                "Soft-deleted group " + group.getName());
    }

    // --- Invitations & Joining ---

    @Transactional(readOnly = true)
    public List<InvitationDto> listGroupInvitations(UUID userId, UUID groupId) {
        requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, userId);
        return invitationRepository.findByGroupIdOrderByCreatedAtDesc(groupId).stream()
                .map(GroupCoordinationService::toInvitationDto).toList();
    }

    @Transactional
    public InvitationDto createInvitation(YatraUserPrincipal principal, UUID groupId, CreateInvitationRequest req) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        if (group.getStatus() != GroupStatus.ACTIVE) {
            throw ApiException.badRequest("Reopen the group to active status before creating new invitations.");
        }
        GroupInvitationEntity inv = createInvitationEntity(
                groupId,
                principal.id(),
                req.label() == null || req.label().isBlank() ? "Group Invitation" : req.label().trim(),
                req.maxUses(),
                req.expiresInHours()
        );
        auditService.logAction(principal, "INVITATION_CREATED", "INVITATION", inv.getId().toString(),
                "Issued group invitation for " + group.getName());
        return toInvitationDto(inv);
    }

    @Transactional
    public InvitationDto revokeInvitation(YatraUserPrincipal principal, UUID groupId, UUID invitationId) {
        requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        GroupInvitationEntity inv = invitationRepository.findById(invitationId)
                .filter(i -> i.getGroupId().equals(groupId))
                .orElseThrow(() -> ApiException.notFound("Invitation not found."));
        inv.setRevoked(true);
        invitationRepository.save(inv);
        auditService.logAction(principal, "INVITATION_REVOKED", "INVITATION", inv.getId().toString(),
                "Revoked group invitation code " + inv.getInviteCode());
        return toInvitationDto(inv);
    }

    @Transactional
    public InvitationDto regenerateInvitation(YatraUserPrincipal principal, UUID groupId, UUID invitationId) {
        requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        GroupInvitationEntity old = invitationRepository.findById(invitationId)
                .filter(i -> i.getGroupId().equals(groupId))
                .orElseThrow(() -> ApiException.notFound("Invitation not found."));
        old.setRevoked(true);
        invitationRepository.save(old);

        GroupInvitationEntity fresh = createInvitationEntity(groupId, principal.id(), old.getLabel(), old.getMaxUses(), 24 * 30);
        auditService.logAction(principal, "INVITATION_REGENERATED", "INVITATION", fresh.getId().toString(),
                "Regenerated invitation code replacing " + old.getInviteCode());
        return toInvitationDto(fresh);
    }

    @Transactional
    public JoinResultDto joinWithCodeOrToken(YatraUserPrincipal principal, JoinGroupByInviteRequest req, String clientKey) {
        rateLimiter.checkOrThrow("invite-join:" + clientKey + ":" + principal.id(),
                props.security().inviteRateLimitPerMinute(),
                "Too many invitation attempts. Please wait a minute before trying again.");

        String raw = req.codeOrToken().trim();
        GroupInvitationEntity inv = invitationRepository.findByInviteCodeIgnoreCase(raw)
                .or(() -> invitationRepository.findByInviteToken(raw))
                .orElseThrow(() -> ApiException.notFound("Invalid invitation code or link. Please verify the code with your group organizer."));

        if (inv.isRevoked()) {
            throw ApiException.badRequest("This invitation has been revoked by the group organizer.");
        }
        if (inv.getExpiresAt() != null && inv.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("This invitation has expired. Ask your organizer for a fresh link.");
        }
        if (inv.getMaxUses() != null && inv.getUseCount() >= inv.getMaxUses()) {
            throw ApiException.badRequest("This invitation has reached its maximum usage limit.");
        }

        PilgrimageGroupEntity group = groupRepository.findByIdAndDeletedAtIsNull(inv.getGroupId())
                .orElseThrow(() -> ApiException.notFound("This pilgrimage group is no longer available."));
        if (group.getStatus() != GroupStatus.ACTIVE) {
            throw ApiException.badRequest("This group is closed or archived and is no longer accepting new members.");
        }
        if (group.getModerationStatus() == ModerationStatus.SUSPENDED) {
            throw ApiException.forbidden("This group is currently restricted by platform moderation.");
        }

        Optional<GroupMembershipEntity> existingMembership = membershipRepository.findByGroupIdAndUserId(group.getId(), principal.id());
        if (existingMembership.isPresent() && existingMembership.get().getParticipationStatus() == ParticipationStatus.JOINED) {
            throw ApiException.conflict("You are already a member of \"" + group.getName() + "\".");
        }

        long activeMembers = membershipRepository.countByGroupIdAndParticipationStatus(group.getId(), ParticipationStatus.JOINED);
        if (activeMembers >= group.getMaxMembers()) {
            throw ApiException.badRequest("This group has reached its maximum member capacity (" + group.getMaxMembers() + ").");
        }

        if (group.isJoinApprovalRequired()) {
            if (joinRequestRepository.findByGroupIdAndUserIdAndStatus(group.getId(), principal.id(), JoinRequestStatus.PENDING).isPresent()) {
                throw ApiException.conflict("You already have a pending join request awaiting organizer approval for this group.");
            }
            JoinRequestEntity jr = new JoinRequestEntity();
            jr.setGroupId(group.getId());
            jr.setUserId(principal.id());
            jr.setInvitationId(inv.getId());
            jr.setMessage(trimToNull(req.message()));
            jr.setAccompanyingFamilyCount(req.accompanyingFamilyCount());
            jr.setStatus(JoinRequestStatus.PENDING);
            joinRequestRepository.save(jr);

            inv.setUseCount(inv.getUseCount() + 1);
            invitationRepository.save(inv);

            notifyGroupOrganizers(group.getId(), NotificationType.JOIN_REQUEST,
                    "New join request for " + group.getName(),
                    principal.displayName() + " requested to join your pilgrimage group.",
                    "/groups/" + group.getId() + "/manage/invitations");

            return new JoinResultDto(
                    "REQUEST_PENDING",
                    group.getId(),
                    group.getName(),
                    jr.getId(),
                    "Your request to join \"" + group.getName() + "\" has been sent for organizer approval."
            );
        }

        GroupMembershipEntity membership = existingMembership.orElseGet(GroupMembershipEntity::new);
        membership.setGroupId(group.getId());
        membership.setUserId(principal.id());
        membership.setRole(MemberRole.PARTICIPANT);
        membership.setParticipationStatus(ParticipationStatus.JOINED);
        membership.setConfirmationStatus(ConfirmationStatus.CONFIRMED);
        membership.setAccompanyingFamilyCount(req.accompanyingFamilyCount());
        membership.setJoinedAt(Instant.now());
        membership.setUpdatedAt(Instant.now());
        membershipRepository.save(membership);

        inv.setUseCount(inv.getUseCount() + 1);
        invitationRepository.save(inv);

        notifyGroupOrganizers(group.getId(), NotificationType.GROUP_INVITATION,
                principal.displayName() + " joined " + group.getName(),
                principal.displayName() + " joined using invitation code " + inv.getInviteCode() + ".",
                "/groups/" + group.getId() + "/participants");

        auditService.recordEvent("INVITATION_ACCEPTED", "ROLE_PILGRIM", group.getDestinationLabel());
        return new JoinResultDto(
                "JOINED_IMMEDIATELY",
                group.getId(),
                group.getName(),
                null,
                "Welcome! You have joined \"" + group.getName() + "\"."
        );
    }

    @Transactional(readOnly = true)
    public List<JoinRequestDto> listMyJoinRequests(UUID userId) {
        return joinRequestRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(jr -> {
                    String gName = groupRepository.findById(jr.getGroupId()).map(PilgrimageGroupEntity::getName).orElse("Group");
                    String uName = userRepository.findById(jr.getUserId()).map(UserEntity::getDisplayName).orElse("Pilgrim");
                    return toJoinRequestDto(jr, gName, uName);
                }).toList();
    }

    @Transactional
    public void cancelMyJoinRequest(UUID userId, Long requestId) {
        JoinRequestEntity jr = joinRequestRepository.findById(requestId)
                .filter(r -> r.getUserId().equals(userId))
                .orElseThrow(() -> ApiException.notFound("Join request not found."));
        if (jr.getStatus() != JoinRequestStatus.PENDING) {
            throw ApiException.badRequest("Only pending requests can be cancelled.");
        }
        jr.setStatus(JoinRequestStatus.CANCELLED);
        jr.setReviewedAt(Instant.now());
        joinRequestRepository.save(jr);
    }

    @Transactional(readOnly = true)
    public List<JoinRequestDto> listGroupJoinRequests(UUID userId, UUID groupId) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, userId);
        return joinRequestRepository.findByGroupIdOrderByCreatedAtDesc(groupId).stream()
                .map(jr -> {
                    String uName = userRepository.findById(jr.getUserId()).map(UserEntity::getDisplayName).orElse("Pilgrim");
                    return toJoinRequestDto(jr, group.getName(), uName);
                }).toList();
    }

    @Transactional
    public JoinRequestDto reviewJoinRequest(YatraUserPrincipal principal, UUID groupId, Long requestId, ReviewJoinRequestDto req) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        JoinRequestEntity jr = joinRequestRepository.findById(requestId)
                .filter(r -> r.getGroupId().equals(groupId))
                .orElseThrow(() -> ApiException.notFound("Join request not found."));

        if (jr.getStatus() != JoinRequestStatus.PENDING) {
            throw ApiException.badRequest("This join request has already been processed.");
        }

        jr.setReviewedBy(principal.id());
        jr.setReviewNote(trimToNull(req.reviewNote()));
        jr.setReviewedAt(Instant.now());

        if (req.approve()) {
            long activeMembers = membershipRepository.countByGroupIdAndParticipationStatus(group.getId(), ParticipationStatus.JOINED);
            if (activeMembers >= group.getMaxMembers()) {
                throw ApiException.badRequest("Group has reached maximum member capacity (" + group.getMaxMembers() + ").");
            }
            jr.setStatus(JoinRequestStatus.APPROVED);
            GroupMembershipEntity membership = membershipRepository.findByGroupIdAndUserId(groupId, jr.getUserId())
                    .orElseGet(GroupMembershipEntity::new);
            membership.setGroupId(groupId);
            membership.setUserId(jr.getUserId());
            membership.setRole(MemberRole.PARTICIPANT);
            membership.setParticipationStatus(ParticipationStatus.JOINED);
            membership.setConfirmationStatus(ConfirmationStatus.CONFIRMED);
            membership.setAccompanyingFamilyCount(jr.getAccompanyingFamilyCount());
            membership.setJoinedAt(Instant.now());
            membership.setUpdatedAt(Instant.now());
            membershipRepository.save(membership);

            notificationService.notifyUser(jr.getUserId(), NotificationType.JOIN_APPROVED,
                    "Join request approved: " + group.getName(),
                    "Your request to join \"" + group.getName() + "\" was approved by " + principal.displayName() + ".",
                    "/groups/" + groupId, true);
            auditService.recordEvent("INVITATION_ACCEPTED", "ROLE_PILGRIM", group.getDestinationLabel());
        } else {
            jr.setStatus(JoinRequestStatus.REJECTED);
            notificationService.notifyUser(jr.getUserId(), NotificationType.JOIN_REJECTED,
                    "Join request update: " + group.getName(),
                    "Your request to join \"" + group.getName() + "\" was declined by the organizer.",
                    "/groups", true);
        }

        joinRequestRepository.save(jr);
        String requesterName = userRepository.findById(jr.getUserId()).map(UserEntity::getDisplayName).orElse("Pilgrim");
        return toJoinRequestDto(jr, group.getName(), requesterName);
    }

    // --- Participants & Roles (with strict privacy enforcement) ---

    @Transactional(readOnly = true)
    public List<ParticipantDto> listParticipants(UUID viewerId, UUID groupId) {
        requireActiveOrArchivedGroup(groupId);
        GroupMembershipEntity viewerMembership = requireActiveMembership(groupId, viewerId);
        boolean viewerIsOrganizer = viewerMembership.getRole() == MemberRole.ORGANIZER;

        List<GroupMembershipEntity> members = membershipRepository
                .findByGroupIdAndParticipationStatusOrderByRoleAscJoinedAtAsc(groupId, ParticipationStatus.JOINED);
        Set<UUID> userIds = members.stream().map(GroupMembershipEntity::getUserId).collect(Collectors.toSet());
        Map<UUID, UserEntity> usersById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(UserEntity::getId, Function.identity()));
        Map<UUID, UserProfileEntity> profilesById = profileRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(UserProfileEntity::getUserId, Function.identity()));

        return members.stream().map(m -> {
            UserEntity u = usersById.get(m.getUserId());
            UserProfileEntity p = profilesById.get(m.getUserId());
            boolean exposeOptInContact = viewerIsOrganizer && p != null
                    && (p.isShareContactWithOrganizers() || m.isEmergencyContactShared());
            return new ParticipantDto(
                    m.getId(),
                    m.getUserId(),
                    u == null ? "Pilgrim" : u.getDisplayName(),
                    m.getRole(),
                    m.getConfirmationStatus(),
                    m.getAccompanyingFamilyCount(),
                    m.isEmergencyContactShared(),
                    exposeOptInContact ? p.getOptionalContactPhone() : null,
                    exposeOptInContact ? p.getEmergencyNote() : null,
                    m.getJoinedAt()
            );
        }).toList();
    }

    @Transactional
    public GroupSummaryDto updateMyMembership(UUID userId, UUID groupId, UpdateMyMembershipRequest req) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        GroupMembershipEntity m = requireActiveMembership(groupId, userId);
        m.setConfirmationStatus(req.confirmationStatus());
        m.setAccompanyingFamilyCount(req.accompanyingFamilyCount());
        m.setEmergencyContactShared(req.emergencyContactShared());
        m.setUpdatedAt(Instant.now());
        membershipRepository.save(m);
        return toGroupSummaryDto(group, m);
    }

    @Transactional
    public void leaveGroup(UUID userId, UUID groupId) {
        requireActiveOrArchivedGroup(groupId);
        GroupMembershipEntity m = requireActiveMembership(groupId, userId);
        if (m.getRole() == MemberRole.ORGANIZER) {
            long orgCount = membershipRepository.countByGroupIdAndRoleAndParticipationStatus(
                    groupId, MemberRole.ORGANIZER, ParticipationStatus.JOINED);
            if (orgCount <= 1) {
                throw ApiException.badRequest("You are the sole organizer. Assign another organizer or archive the group before leaving.");
            }
        }
        m.setParticipationStatus(ParticipationStatus.LEFT);
        m.setUpdatedAt(Instant.now());
        membershipRepository.save(m);
    }

    @Transactional
    public ParticipantDto updateParticipantRole(YatraUserPrincipal principal, UUID groupId, UUID targetUserId, MemberRole newRole) {
        requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        GroupMembershipEntity target = requireActiveMembership(groupId, targetUserId);

        if (target.getRole() == MemberRole.ORGANIZER && newRole != MemberRole.ORGANIZER) {
            long orgCount = membershipRepository.countByGroupIdAndRoleAndParticipationStatus(
                    groupId, MemberRole.ORGANIZER, ParticipationStatus.JOINED);
            if (orgCount <= 1) {
                throw ApiException.badRequest("Cannot remove organizer role from the last organizer of the group.");
            }
        }
        target.setRole(newRole);
        target.setUpdatedAt(Instant.now());
        membershipRepository.save(target);

        if (newRole == MemberRole.ORGANIZER) {
            userRepository.findById(targetUserId).ifPresent(user -> {
                roleRepository.findByName("ROLE_ORGANIZER").ifPresent(orgRole -> {
                    if (user.getRoles().add(orgRole)) {
                        userRepository.save(user);
                    }
                });
            });
        }

        auditService.logAction(principal, "MEMBER_ROLE_UPDATED", "GROUP_MEMBER", groupId + ":" + targetUserId,
                "Updated participant role to " + newRole);
        return listParticipants(principal.id(), groupId).stream()
                .filter(p -> p.userId().equals(targetUserId)).findFirst().orElseThrow();
    }

    @Transactional
    public void removeParticipant(YatraUserPrincipal principal, UUID groupId, UUID targetUserId) {
        requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        if (principal.id().equals(targetUserId)) {
            throw ApiException.badRequest("Use Leave Group to remove yourself.");
        }
        GroupMembershipEntity target = requireActiveMembership(groupId, targetUserId);
        if (target.getRole() == MemberRole.ORGANIZER) {
            long orgCount = membershipRepository.countByGroupIdAndRoleAndParticipationStatus(
                    groupId, MemberRole.ORGANIZER, ParticipationStatus.JOINED);
            if (orgCount <= 1) {
                throw ApiException.badRequest("Cannot remove the last organizer.");
            }
        }
        target.setParticipationStatus(ParticipationStatus.REMOVED);
        target.setUpdatedAt(Instant.now());
        membershipRepository.save(target);

        auditService.logAction(principal, "MEMBER_REMOVED", "GROUP_MEMBER", groupId + ":" + targetUserId,
                "Removed participant from group");
    }

    // --- Itinerary CRUD & Reordering ---

    @Transactional(readOnly = true)
    public List<ItineraryItemDto> listItinerary(UUID userId, UUID groupId) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        requireActiveMembership(groupId, userId);
        List<ItineraryItemEntity> items = itineraryRepository.findByGroupIdOrderByActivityDateAscSortOrderAscStartTimeAsc(groupId);
        Map<UUID, String> creatorNames = loadDisplayNames(items.stream().map(ItineraryItemEntity::getCreatedBy).filter(Objects::nonNull).toList());
        return items.stream().map(i -> toItineraryDto(i, group.getName(), creatorNames.getOrDefault(i.getCreatedBy(), "Organizer"))).toList();
    }

    @Transactional(readOnly = true)
    public List<ItineraryItemDto> listUpcomingItineraryAcrossMyGroups(UUID userId) {
        List<GroupMembershipEntity> memberships = membershipRepository
                .findByUserIdAndParticipationStatusOrderByJoinedAtDesc(userId, ParticipationStatus.JOINED);
        if (memberships.isEmpty()) {
            return List.of();
        }
        List<UUID> groupIds = memberships.stream().map(GroupMembershipEntity::getGroupId).toList();
        Map<UUID, String> groupNames = groupRepository.findAllById(groupIds).stream()
                .filter(g -> g.getDeletedAt() == null)
                .collect(Collectors.toMap(PilgrimageGroupEntity::getId, PilgrimageGroupEntity::getName));
        return itineraryRepository.findByGroupIdInOrderByActivityDateAscSortOrderAscStartTimeAsc(groupNames.keySet())
                .stream()
                .limit(10)
                .map(i -> toItineraryDto(i, groupNames.getOrDefault(i.getGroupId(), "Group"), "Organizer"))
                .toList();
    }

    @Transactional
    public ItineraryItemDto addItineraryItem(YatraUserPrincipal principal, UUID groupId, UpsertItineraryRequest req) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        validateItineraryRange(group, req);

        ItineraryItemEntity item = new ItineraryItemEntity();
        item.setGroupId(groupId);
        applyItineraryFields(item, req);
        item.setCreatedBy(principal.id());
        itineraryRepository.save(item);

        notifyAllGroupMembersExcept(groupId, principal.id(), NotificationType.ITINERARY_UPDATED,
                "Itinerary updated in " + group.getName(),
                "Added \"" + item.getTitle() + "\" on " + item.getActivityDate() + " at " + item.getLocationName() + ".",
                "/groups/" + groupId + "/itinerary");

        return toItineraryDto(item, group.getName(), principal.displayName());
    }

    @Transactional
    public ItineraryItemDto updateItineraryItem(YatraUserPrincipal principal, UUID groupId, Long itemId, UpsertItineraryRequest req) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        validateItineraryRange(group, req);

        ItineraryItemEntity item = itineraryRepository.findByIdAndGroupId(itemId, groupId)
                .orElseThrow(() -> ApiException.notFound("Itinerary item not found."));
        applyItineraryFields(item, req);
        item.setUpdatedAt(Instant.now());
        itineraryRepository.save(item);

        notifyAllGroupMembersExcept(groupId, principal.id(), NotificationType.ITINERARY_UPDATED,
                "Schedule change in " + group.getName(),
                "Updated \"" + item.getTitle() + "\" (" + item.getActivityDate() + ").",
                "/groups/" + groupId + "/itinerary");

        return toItineraryDto(item, group.getName(), principal.displayName());
    }

    @Transactional
    public List<ItineraryItemDto> reorderItinerary(YatraUserPrincipal principal, UUID groupId, List<Long> orderedIds) {
        requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        Map<Long, ItineraryItemEntity> byId = itineraryRepository.findByGroupIdOrderByActivityDateAscSortOrderAscStartTimeAsc(groupId)
                .stream().collect(Collectors.toMap(ItineraryItemEntity::getId, Function.identity()));
        int order = 0;
        for (Long id : orderedIds) {
            ItineraryItemEntity entity = byId.get(id);
            if (entity != null) {
                entity.setSortOrder(order++);
                entity.setUpdatedAt(Instant.now());
                itineraryRepository.save(entity);
            }
        }
        return listItinerary(principal.id(), groupId);
    }

    @Transactional
    public void deleteItineraryItem(YatraUserPrincipal principal, UUID groupId, Long itemId) {
        requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        ItineraryItemEntity item = itineraryRepository.findByIdAndGroupId(itemId, groupId)
                .orElseThrow(() -> ApiException.notFound("Itinerary item not found."));
        itineraryRepository.delete(item);
    }

    // --- Group Checklist & Task Coordination ---

    @Transactional(readOnly = true)
    public List<GroupTaskDto> listGroupTasks(UUID userId, UUID groupId) {
        requireActiveOrArchivedGroup(groupId);
        requireActiveMembership(groupId, userId);
        List<GroupTaskEntity> tasks = taskRepository.findByGroupIdOrderByCompletedAscDueDateAscCreatedAtAsc(groupId);
        List<UUID> ids = new ArrayList<>();
        tasks.forEach(t -> {
            if (t.getAssignedToUserId() != null) ids.add(t.getAssignedToUserId());
            if (t.getCompletedByUserId() != null) ids.add(t.getCompletedByUserId());
        });
        Map<UUID, String> names = loadDisplayNames(ids);
        return tasks.stream().map(t -> toGroupTaskDto(t, names)).toList();
    }

    @Transactional
    public GroupTaskDto createGroupTask(YatraUserPrincipal principal, UUID groupId, UpsertGroupTaskRequest req) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        if (req.assignedToUserId() != null) {
            requireActiveMembership(groupId, req.assignedToUserId());
        }
        GroupTaskEntity task = new GroupTaskEntity();
        task.setGroupId(groupId);
        task.setCategory(req.category());
        task.setTitle(req.title().trim());
        task.setDescription(trimToNull(req.description()));
        task.setAssignedToUserId(req.assignedToUserId());
        task.setDueDate(req.dueDate());
        task.setCompleted(req.completed());
        task.setCreatedBy(principal.id());
        taskRepository.save(task);

        if (req.assignedToUserId() != null && !req.assignedToUserId().equals(principal.id())) {
            notificationService.notifyUser(req.assignedToUserId(), NotificationType.TASK_ASSIGNED,
                    "Task assigned in " + group.getName(),
                    principal.displayName() + " assigned you: \"" + task.getTitle() + "\".",
                    "/groups/" + groupId, true);
        }
        return toGroupTaskDto(task, loadDisplayNames(req.assignedToUserId() == null ? List.of() : List.of(req.assignedToUserId())));
    }

    @Transactional
    public GroupTaskDto updateGroupTask(YatraUserPrincipal principal, UUID groupId, Long taskId, UpsertGroupTaskRequest req) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        GroupMembershipEntity myMembership = requireActiveMembership(groupId, principal.id());
        GroupTaskEntity task = taskRepository.findByIdAndGroupId(taskId, groupId)
                .orElseThrow(() -> ApiException.notFound("Group task not found."));

        // Organizers can edit everything; assigned members can mark their assigned/shared task complete
        boolean isOrganizer = myMembership.getRole() == MemberRole.ORGANIZER;
        if (!isOrganizer) {
            task.setCompleted(req.completed());
            task.setCompletedByUserId(req.completed() ? principal.id() : null);
            task.setCompletedAt(req.completed() ? Instant.now() : null);
            task.setUpdatedAt(Instant.now());
            taskRepository.save(task);
        } else {
            UUID previousAssignee = task.getAssignedToUserId();
            if (req.assignedToUserId() != null) {
                requireActiveMembership(groupId, req.assignedToUserId());
            }
            task.setCategory(req.category());
            task.setTitle(req.title().trim());
            task.setDescription(trimToNull(req.description()));
            task.setAssignedToUserId(req.assignedToUserId());
            task.setDueDate(req.dueDate());
            task.setCompleted(req.completed());
            task.setCompletedByUserId(req.completed() ? principal.id() : null);
            task.setCompletedAt(req.completed() ? Instant.now() : null);
            task.setUpdatedAt(Instant.now());
            taskRepository.save(task);

            if (req.assignedToUserId() != null
                    && !req.assignedToUserId().equals(previousAssignee)
                    && !req.assignedToUserId().equals(principal.id())) {
                notificationService.notifyUser(req.assignedToUserId(), NotificationType.TASK_ASSIGNED,
                        "Task assigned in " + group.getName(),
                        principal.displayName() + " assigned you: \"" + task.getTitle() + "\".",
                        "/groups/" + groupId, true);
            }
        }

        List<UUID> lookupIds = new ArrayList<>();
        if (task.getAssignedToUserId() != null) lookupIds.add(task.getAssignedToUserId());
        if (task.getCompletedByUserId() != null) lookupIds.add(task.getCompletedByUserId());
        return toGroupTaskDto(task, loadDisplayNames(lookupIds));
    }

    @Transactional
    public void deleteGroupTask(YatraUserPrincipal principal, UUID groupId, Long taskId) {
        requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        GroupTaskEntity task = taskRepository.findByIdAndGroupId(taskId, groupId)
                .orElseThrow(() -> ApiException.notFound("Group task not found."));
        taskRepository.delete(task);
    }

    // --- Meeting Points ---

    @Transactional(readOnly = true)
    public List<MeetingPointDto> listMeetingPoints(UUID userId, UUID groupId) {
        requireActiveOrArchivedGroup(groupId);
        requireActiveMembership(groupId, userId);
        return meetingPointRepository.findByGroupIdOrderByMeetingDateAscMeetingTimeAscIdAsc(groupId)
                .stream().map(GroupCoordinationService::toMeetingPointDto).toList();
    }

    @Transactional
    public MeetingPointDto createMeetingPoint(YatraUserPrincipal principal, UUID groupId, UpsertMeetingPointRequest req) {
        PilgrimageGroupEntity group = requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        MeetingPointEntity mp = new MeetingPointEntity();
        mp.setGroupId(groupId);
        applyMeetingPointFields(mp, req);
        mp.setCreatedBy(principal.id());
        meetingPointRepository.save(mp);

        notifyAllGroupMembersExcept(groupId, principal.id(), NotificationType.GROUP_UPDATE,
                "New meeting point in " + group.getName(),
                "Designated meeting point: \"" + mp.getName() + "\" (" + mp.getAddressText() + ").",
                "/groups/" + groupId + "/meeting-points");

        return toMeetingPointDto(mp);
    }

    @Transactional
    public MeetingPointDto updateMeetingPoint(YatraUserPrincipal principal, UUID groupId, Long pointId, UpsertMeetingPointRequest req) {
        requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        MeetingPointEntity mp = meetingPointRepository.findByIdAndGroupId(pointId, groupId)
                .orElseThrow(() -> ApiException.notFound("Meeting point not found."));
        applyMeetingPointFields(mp, req);
        mp.setUpdatedAt(Instant.now());
        meetingPointRepository.save(mp);
        return toMeetingPointDto(mp);
    }

    @Transactional
    public void deleteMeetingPoint(YatraUserPrincipal principal, UUID groupId, Long pointId) {
        requireActiveOrArchivedGroup(groupId);
        requireOrganizerMembership(groupId, principal.id());
        MeetingPointEntity mp = meetingPointRepository.findByIdAndGroupId(pointId, groupId)
                .orElseThrow(() -> ApiException.notFound("Meeting point not found."));
        meetingPointRepository.delete(mp);
    }

    // --- Sanitized Public Share Summary (Zero PII / Zero Invite Secrets Exposed) ---

    @Transactional(readOnly = true)
    public PublicSharedGroupSummaryDto getPublicSharedSummary(String shareSlug) {
        PilgrimageGroupEntity group = groupRepository.findByShareSlugAndShareEnabledTrueAndDeletedAtIsNull(shareSlug)
                .filter(g -> g.getModerationStatus() != ModerationStatus.SUSPENDED)
                .orElseThrow(() -> ApiException.notFound("This shared group summary link is disabled or does not exist."));

        long confirmedHeadcount = membershipRepository
                .findByGroupIdAndParticipationStatusOrderByRoleAscJoinedAtAsc(group.getId(), ParticipationStatus.JOINED)
                .stream()
                .filter(m -> m.getConfirmationStatus() == ConfirmationStatus.CONFIRMED)
                .mapToLong(m -> 1L + m.getAccompanyingFamilyCount())
                .sum();

        var itinerary = itineraryRepository.findByGroupIdOrderByActivityDateAscSortOrderAscStartTimeAsc(group.getId())
                .stream()
                .map(i -> new PublicSharedGroupSummaryDto.PublicItinerarySummaryItem(
                        i.getActivityDate(), i.getStartTime(), i.getEndTime(),
                        i.getTitle(), i.getLocationName(), i.getPreparationNotes()))
                .toList();

        var points = meetingPointRepository.findByGroupIdOrderByMeetingDateAscMeetingTimeAscIdAsc(group.getId())
                .stream()
                .map(mp -> new PublicSharedGroupSummaryDto.PublicMeetingPointSummaryItem(
                        mp.getName(), mp.getAddressText(), mp.getLatitude(), mp.getLongitude(),
                        mp.getMeetingDate(), mp.getMeetingTime(), mp.getInstructions(), mp.isFallbackPoint()))
                .toList();

        return new PublicSharedGroupSummaryDto(
                group.getName(),
                group.getDescription(),
                group.getDestinationLabel(),
                group.getArrivalDate(),
                group.getDepartureDate(),
                group.getPreferredLanguage(),
                group.getStatus(),
                group.getTravelNotes(),
                confirmedHeadcount,
                itinerary,
                points
        );
    }

    // --- Helpers ---

    private GroupInvitationEntity createInvitationEntity(UUID groupId, UUID creatorId, String label, Integer maxUses, Integer expiresHours) {
        GroupInvitationEntity inv = new GroupInvitationEntity();
        inv.setId(UUID.randomUUID());
        inv.setGroupId(groupId);
        inv.setInviteCode(TokenHashUtil.generateSecureInviteCode());
        inv.setInviteToken(TokenHashUtil.randomUrlSafeToken(30));
        inv.setLabel(label);
        inv.setMaxUses(maxUses);
        inv.setExpiresAt(expiresHours == null ? null : Instant.now().plus(Duration.ofHours(expiresHours)));
        inv.setCreatedBy(creatorId);
        return invitationRepository.save(inv);
    }

    private PilgrimageGroupEntity requireActiveOrArchivedGroup(UUID groupId) {
        PilgrimageGroupEntity group = groupRepository.findByIdAndDeletedAtIsNull(groupId)
                .orElseThrow(() -> ApiException.notFound("Group not found."));
        if (group.getModerationStatus() == ModerationStatus.SUSPENDED) {
            throw ApiException.forbidden("This group has been suspended by moderation.");
        }
        return group;
    }

    private GroupMembershipEntity requireActiveMembership(UUID groupId, UUID userId) {
        return membershipRepository.findByGroupIdAndUserId(groupId, userId)
                .filter(m -> m.getParticipationStatus() == ParticipationStatus.JOINED)
                .orElseThrow(() -> ApiException.forbidden("You do not have access to this private pilgrimage group."));
    }

    private GroupMembershipEntity requireOrganizerMembership(UUID groupId, UUID userId) {
        GroupMembershipEntity m = requireActiveMembership(groupId, userId);
        if (m.getRole() != MemberRole.ORGANIZER) {
            throw ApiException.forbidden("Only group organizers can perform this action.");
        }
        return m;
    }

    private static void validateDates(java.time.LocalDate arrival, java.time.LocalDate departure) {
        if (departure.isBefore(arrival)) {
            throw ApiException.badRequest("Departure date cannot be earlier than arrival date.");
        }
        if (departure.isAfter(arrival.plusDays(60))) {
            throw ApiException.badRequest("Group trip span cannot exceed 60 days.");
        }
    }

    private static void validateItineraryRange(PilgrimageGroupEntity group, UpsertItineraryRequest req) {
        if (req.activityDate().isBefore(group.getArrivalDate().minusDays(3))
                || req.activityDate().isAfter(group.getDepartureDate().plusDays(3))) {
            throw ApiException.badRequest("Activity date must be within or near the group's planned travel dates ("
                    + group.getArrivalDate() + " to " + group.getDepartureDate() + ").");
        }
        if (req.startTime() != null && req.endTime() != null && req.endTime().isBefore(req.startTime())) {
            throw ApiException.badRequest("End time cannot be earlier than start time.");
        }
    }

    private static void applyItineraryFields(ItineraryItemEntity item, UpsertItineraryRequest req) {
        item.setActivityDate(req.activityDate());
        item.setStartTime(req.startTime());
        item.setEndTime(req.endTime());
        item.setTitle(req.title().trim());
        item.setDescription(trimToNull(req.description()));
        item.setLocationName(req.locationName().trim());
        item.setDestinationId(req.destinationId());
        item.setLatitude(req.latitude());
        item.setLongitude(req.longitude());
        item.setPreparationNotes(trimToNull(req.preparationNotes()));
        if (req.sortOrder() != null) {
            item.setSortOrder(req.sortOrder());
        }
    }

    private static void applyMeetingPointFields(MeetingPointEntity mp, UpsertMeetingPointRequest req) {
        mp.setName(req.name().trim());
        mp.setDescription(trimToNull(req.description()));
        mp.setAddressText(req.addressText().trim());
        mp.setLatitude(req.latitude());
        mp.setLongitude(req.longitude());
        mp.setMeetingDate(req.meetingDate());
        mp.setMeetingTime(req.meetingTime());
        mp.setInstructions(trimToNull(req.instructions()));
        mp.setFallbackPoint(req.fallbackPoint());
    }

    private void notifyGroupOrganizers(UUID groupId, NotificationType type, String title, String body, String url) {
        membershipRepository.findByGroupIdAndParticipationStatusOrderByRoleAscJoinedAtAsc(groupId, ParticipationStatus.JOINED)
                .stream()
                .filter(m -> m.getRole() == MemberRole.ORGANIZER)
                .forEach(m -> notificationService.notifyUser(m.getUserId(), type, title, body, url, true));
    }

    private void notifyAllGroupMembersExcept(UUID groupId, UUID actorId, NotificationType type, String title, String body, String url) {
        membershipRepository.findByGroupIdAndParticipationStatusOrderByRoleAscJoinedAtAsc(groupId, ParticipationStatus.JOINED)
                .stream()
                .filter(m -> !m.getUserId().equals(actorId))
                .forEach(m -> notificationService.notifyUser(m.getUserId(), type, title, body, url, false));
    }

    private Map<UUID, String> loadDisplayNames(Collection<UUID> ids) {
        if (ids.isEmpty()) return Map.of();
        return userRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(UserEntity::getId, UserEntity::getDisplayName));
    }

    private GroupSummaryDto toGroupSummaryDto(PilgrimageGroupEntity g, GroupMembershipEntity myMembership) {
        List<GroupMembershipEntity> joined = membershipRepository
                .findByGroupIdAndParticipationStatusOrderByRoleAscJoinedAtAsc(g.getId(), ParticipationStatus.JOINED);
        long memberCount = joined.size();
        long headcount = joined.stream().mapToLong(m -> 1L + m.getAccompanyingFamilyCount()).sum();
        long pendingRequests = myMembership.getRole() == MemberRole.ORGANIZER
                ? joinRequestRepository.countByGroupIdAndStatus(g.getId(), JoinRequestStatus.PENDING)
                : 0L;
        long openTasks = taskRepository.countByGroupIdAndCompletedFalse(g.getId());

        return new GroupSummaryDto(
                g.getId(),
                g.getName(),
                g.getDescription(),
                g.getDestinationId(),
                g.getDestinationLabel(),
                g.getArrivalDate(),
                g.getDepartureDate(),
                g.getPreferredLanguage(),
                g.getVisibility(),
                g.isJoinApprovalRequired(),
                g.getOrganizerContactPreference(),
                g.getTravelNotes(),
                g.getMaxMembers(),
                g.getShareSlug(),
                g.isShareEnabled(),
                g.getStatus(),
                g.getModerationStatus(),
                myMembership.getRole(),
                myMembership.getConfirmationStatus(),
                myMembership.getAccompanyingFamilyCount(),
                memberCount,
                headcount,
                pendingRequests,
                openTasks,
                g.getCreatedAt(),
                g.getUpdatedAt()
        );
    }

    private static InvitationDto toInvitationDto(GroupInvitationEntity i) {
        return new InvitationDto(
                i.getId(), i.getGroupId(), i.getInviteCode(), i.getInviteToken(),
                i.getLabel(), i.getMaxUses(), i.getUseCount(), i.getExpiresAt(),
                i.isRevoked(), i.getCreatedAt());
    }

    private static JoinRequestDto toJoinRequestDto(JoinRequestEntity r, String groupName, String requesterDisplayName) {
        return new JoinRequestDto(
                r.getId(), r.getGroupId(), groupName, r.getUserId(), requesterDisplayName,
                r.getMessage(), r.getAccompanyingFamilyCount(), r.getStatus(),
                r.getReviewNote(), r.getReviewedAt(), r.getCreatedAt());
    }

    private static ItineraryItemDto toItineraryDto(ItineraryItemEntity i, String groupName, String creatorName) {
        return new ItineraryItemDto(
                i.getId(), i.getGroupId(), groupName, i.getActivityDate(),
                i.getStartTime(), i.getEndTime(), i.getTitle(), i.getDescription(),
                i.getLocationName(), i.getDestinationId(), i.getLatitude(), i.getLongitude(),
                i.getPreparationNotes(), i.getSortOrder(), creatorName,
                i.getCreatedAt(), i.getUpdatedAt());
    }

    private static GroupTaskDto toGroupTaskDto(GroupTaskEntity t, Map<UUID, String> names) {
        return new GroupTaskDto(
                t.getId(), t.getGroupId(), t.getCategory(), t.getTitle(), t.getDescription(),
                t.getAssignedToUserId(),
                t.getAssignedToUserId() == null ? null : names.get(t.getAssignedToUserId()),
                t.getDueDate(), t.isCompleted(),
                t.getCompletedByUserId() == null ? null : names.get(t.getCompletedByUserId()),
                t.getCompletedAt(), t.isSampleContent(), t.getCreatedAt(), t.getUpdatedAt());
    }

    private static MeetingPointDto toMeetingPointDto(MeetingPointEntity mp) {
        return new MeetingPointDto(
                mp.getId(), mp.getGroupId(), mp.getName(), mp.getDescription(),
                mp.getAddressText(), mp.getLatitude(), mp.getLongitude(),
                mp.getMeetingDate(), mp.getMeetingTime(), mp.getInstructions(),
                mp.isFallbackPoint(), mp.getUpdatedAt());
    }

    private static String trimToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }
}
