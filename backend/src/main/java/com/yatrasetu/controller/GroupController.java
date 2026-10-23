package com.yatrasetu.controller;

import com.yatrasetu.dto.GroupDtos.*;
import com.yatrasetu.security.YatraUserPrincipal;
import com.yatrasetu.service.GroupCoordinationService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Pilgrimage Group Coordination")
public class GroupController {

    private final GroupCoordinationService groupService;

    public GroupController(GroupCoordinationService groupService) {
        this.groupService = groupService;
    }

    @PostMapping("/groups")
    @ResponseStatus(HttpStatus.CREATED)
    public GroupSummaryDto createGroup(@Valid @RequestBody CreateGroupRequest req) {
        return groupService.createGroup(YatraUserPrincipal.requireCurrent(), req);
    }

    @GetMapping("/groups")
    public List<GroupSummaryDto> listMyGroups() {
        return groupService.listMyGroups(YatraUserPrincipal.requireCurrent().id());
    }

    @GetMapping("/organizer/groups")
    public List<GroupSummaryDto> listOrganizerGroups() {
        return groupService.listOrganizerGroups(YatraUserPrincipal.requireCurrent().id());
    }

    @GetMapping("/groups/upcoming-itinerary")
    public List<ItineraryItemDto> upcomingItineraryAcrossGroups() {
        return groupService.listUpcomingItineraryAcrossMyGroups(YatraUserPrincipal.requireCurrent().id());
    }

    @PostMapping("/groups/join")
    public JoinResultDto joinGroup(@Valid @RequestBody JoinGroupByInviteRequest req, HttpServletRequest httpReq) {
        String ip = httpReq.getRemoteAddr() == null ? "local" : httpReq.getRemoteAddr();
        return groupService.joinWithCodeOrToken(YatraUserPrincipal.requireCurrent(), req, ip);
    }

    @GetMapping("/groups/my-join-requests")
    public List<JoinRequestDto> listMyJoinRequests() {
        return groupService.listMyJoinRequests(YatraUserPrincipal.requireCurrent().id());
    }

    @DeleteMapping("/groups/my-join-requests/{requestId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelMyJoinRequest(@PathVariable Long requestId) {
        groupService.cancelMyJoinRequest(YatraUserPrincipal.requireCurrent().id(), requestId);
    }

    @GetMapping("/groups/{groupId}")
    public GroupSummaryDto getGroup(@PathVariable UUID groupId) {
        return groupService.getGroupDetail(YatraUserPrincipal.requireCurrent().id(), groupId);
    }

    @PutMapping("/groups/{groupId}")
    public GroupSummaryDto updateGroup(@PathVariable UUID groupId, @Valid @RequestBody UpdateGroupRequest req) {
        return groupService.updateGroup(YatraUserPrincipal.requireCurrent(), groupId, req);
    }

    @PutMapping("/groups/{groupId}/share")
    public GroupSummaryDto updateShareSettings(@PathVariable UUID groupId, @Valid @RequestBody ShareSettingsRequest req) {
        return groupService.updateShareSettings(YatraUserPrincipal.requireCurrent(), groupId, req);
    }

    @PutMapping("/groups/{groupId}/status")
    public GroupSummaryDto updateStatus(@PathVariable UUID groupId, @Valid @RequestBody GroupStatusChangeRequest req) {
        return groupService.changeGroupStatus(YatraUserPrincipal.requireCurrent(), groupId, req.status());
    }

    @DeleteMapping("/groups/{groupId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteGroup(@PathVariable UUID groupId) {
        groupService.softDeleteGroup(YatraUserPrincipal.requireCurrent(), groupId);
    }

    @PostMapping("/groups/{groupId}/leave")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leaveGroup(@PathVariable UUID groupId) {
        groupService.leaveGroup(YatraUserPrincipal.requireCurrent().id(), groupId);
    }

    @PutMapping("/groups/{groupId}/my-membership")
    public GroupSummaryDto updateMyMembership(
            @PathVariable UUID groupId,
            @Valid @RequestBody UpdateMyMembershipRequest req) {
        return groupService.updateMyMembership(YatraUserPrincipal.requireCurrent().id(), groupId, req);
    }

    // Participants
    @GetMapping("/groups/{groupId}/participants")
    public List<ParticipantDto> listParticipants(@PathVariable UUID groupId) {
        return groupService.listParticipants(YatraUserPrincipal.requireCurrent().id(), groupId);
    }

    @PutMapping("/groups/{groupId}/participants/{targetUserId}/role")
    public ParticipantDto updateParticipantRole(
            @PathVariable UUID groupId,
            @PathVariable UUID targetUserId,
            @Valid @RequestBody UpdateMemberRoleRequest req) {
        return groupService.updateParticipantRole(YatraUserPrincipal.requireCurrent(), groupId, targetUserId, req.role());
    }

    @DeleteMapping("/groups/{groupId}/participants/{targetUserId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeParticipant(@PathVariable UUID groupId, @PathVariable UUID targetUserId) {
        groupService.removeParticipant(YatraUserPrincipal.requireCurrent(), groupId, targetUserId);
    }

    // Invitations & Join Requests
    @GetMapping("/groups/{groupId}/invitations")
    public List<InvitationDto> listInvitations(@PathVariable UUID groupId) {
        return groupService.listGroupInvitations(YatraUserPrincipal.requireCurrent().id(), groupId);
    }

    @PostMapping("/groups/{groupId}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public InvitationDto createInvitation(@PathVariable UUID groupId, @Valid @RequestBody CreateInvitationRequest req) {
        return groupService.createInvitation(YatraUserPrincipal.requireCurrent(), groupId, req);
    }

    @PostMapping("/groups/{groupId}/invitations/{invitationId}/revoke")
    public InvitationDto revokeInvitation(@PathVariable UUID groupId, @PathVariable UUID invitationId) {
        return groupService.revokeInvitation(YatraUserPrincipal.requireCurrent(), groupId, invitationId);
    }

    @PostMapping("/groups/{groupId}/invitations/{invitationId}/regenerate")
    public InvitationDto regenerateInvitation(@PathVariable UUID groupId, @PathVariable UUID invitationId) {
        return groupService.regenerateInvitation(YatraUserPrincipal.requireCurrent(), groupId, invitationId);
    }

    @GetMapping("/groups/{groupId}/join-requests")
    public List<JoinRequestDto> listGroupJoinRequests(@PathVariable UUID groupId) {
        return groupService.listGroupJoinRequests(YatraUserPrincipal.requireCurrent().id(), groupId);
    }

    @PostMapping("/groups/{groupId}/join-requests/{requestId}/review")
    public JoinRequestDto reviewJoinRequest(
            @PathVariable UUID groupId,
            @PathVariable Long requestId,
            @Valid @RequestBody ReviewJoinRequestDto req) {
        return groupService.reviewJoinRequest(YatraUserPrincipal.requireCurrent(), groupId, requestId, req);
    }

    // Itinerary
    @GetMapping("/groups/{groupId}/itinerary")
    public List<ItineraryItemDto> listItinerary(@PathVariable UUID groupId) {
        return groupService.listItinerary(YatraUserPrincipal.requireCurrent().id(), groupId);
    }

    @PostMapping("/groups/{groupId}/itinerary")
    @ResponseStatus(HttpStatus.CREATED)
    public ItineraryItemDto addItinerary(@PathVariable UUID groupId, @Valid @RequestBody UpsertItineraryRequest req) {
        return groupService.addItineraryItem(YatraUserPrincipal.requireCurrent(), groupId, req);
    }

    @PutMapping("/groups/{groupId}/itinerary/{itemId}")
    public ItineraryItemDto updateItinerary(
            @PathVariable UUID groupId,
            @PathVariable Long itemId,
            @Valid @RequestBody UpsertItineraryRequest req) {
        return groupService.updateItineraryItem(YatraUserPrincipal.requireCurrent(), groupId, itemId, req);
    }

    @PutMapping("/groups/{groupId}/itinerary/reorder")
    public List<ItineraryItemDto> reorderItinerary(
            @PathVariable UUID groupId,
            @Valid @RequestBody ReorderItineraryRequest req) {
        return groupService.reorderItinerary(YatraUserPrincipal.requireCurrent(), groupId, req.orderedItemIds());
    }

    @DeleteMapping("/groups/{groupId}/itinerary/{itemId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteItinerary(@PathVariable UUID groupId, @PathVariable Long itemId) {
        groupService.deleteItineraryItem(YatraUserPrincipal.requireCurrent(), groupId, itemId);
    }

    // Group Tasks
    @GetMapping("/groups/{groupId}/tasks")
    public List<GroupTaskDto> listTasks(@PathVariable UUID groupId) {
        return groupService.listGroupTasks(YatraUserPrincipal.requireCurrent().id(), groupId);
    }

    @PostMapping("/groups/{groupId}/tasks")
    @ResponseStatus(HttpStatus.CREATED)
    public GroupTaskDto createTask(@PathVariable UUID groupId, @Valid @RequestBody UpsertGroupTaskRequest req) {
        return groupService.createGroupTask(YatraUserPrincipal.requireCurrent(), groupId, req);
    }

    @PutMapping("/groups/{groupId}/tasks/{taskId}")
    public GroupTaskDto updateTask(
            @PathVariable UUID groupId,
            @PathVariable Long taskId,
            @Valid @RequestBody UpsertGroupTaskRequest req) {
        return groupService.updateGroupTask(YatraUserPrincipal.requireCurrent(), groupId, taskId, req);
    }

    @DeleteMapping("/groups/{groupId}/tasks/{taskId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(@PathVariable UUID groupId, @PathVariable Long taskId) {
        groupService.deleteGroupTask(YatraUserPrincipal.requireCurrent(), groupId, taskId);
    }

    // Meeting Points
    @GetMapping("/groups/{groupId}/meeting-points")
    public List<MeetingPointDto> listMeetingPoints(@PathVariable UUID groupId) {
        return groupService.listMeetingPoints(YatraUserPrincipal.requireCurrent().id(), groupId);
    }

    @PostMapping("/groups/{groupId}/meeting-points")
    @ResponseStatus(HttpStatus.CREATED)
    public MeetingPointDto createMeetingPoint(
            @PathVariable UUID groupId,
            @Valid @RequestBody UpsertMeetingPointRequest req) {
        return groupService.createMeetingPoint(YatraUserPrincipal.requireCurrent(), groupId, req);
    }

    @PutMapping("/groups/{groupId}/meeting-points/{pointId}")
    public MeetingPointDto updateMeetingPoint(
            @PathVariable UUID groupId,
            @PathVariable Long pointId,
            @Valid @RequestBody UpsertMeetingPointRequest req) {
        return groupService.updateMeetingPoint(YatraUserPrincipal.requireCurrent(), groupId, pointId, req);
    }

    @DeleteMapping("/groups/{groupId}/meeting-points/{pointId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMeetingPoint(@PathVariable UUID groupId, @PathVariable Long pointId) {
        groupService.deleteMeetingPoint(YatraUserPrincipal.requireCurrent(), groupId, pointId);
    }
}
