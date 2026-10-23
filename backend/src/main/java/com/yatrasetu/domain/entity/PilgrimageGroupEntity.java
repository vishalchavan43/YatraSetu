package com.yatrasetu.domain.entity;

import com.yatrasetu.domain.enums.DomainEnums.GroupStatus;
import com.yatrasetu.domain.enums.DomainEnums.GroupVisibility;
import com.yatrasetu.domain.enums.DomainEnums.ModerationStatus;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "pilgrimage_groups")
public class PilgrimageGroupEntity {

    @Id
    private UUID id;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "destination_id")
    private Long destinationId;

    @Column(name = "destination_label", nullable = false, length = 200)
    private String destinationLabel;

    @Column(name = "arrival_date", nullable = false)
    private LocalDate arrivalDate;

    @Column(name = "departure_date", nullable = false)
    private LocalDate departureDate;

    @Column(name = "preferred_language", nullable = false, length = 10)
    private String preferredLanguage = "en";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private GroupVisibility visibility = GroupVisibility.PRIVATE;

    @Column(name = "join_approval_required", nullable = false)
    private boolean joinApprovalRequired = false;

    @Column(name = "organizer_contact_preference", length = 255)
    private String organizerContactPreference;

    @Column(name = "travel_notes", columnDefinition = "TEXT")
    private String travelNotes;

    @Column(name = "max_members", nullable = false)
    private int maxMembers = 50;

    @Column(name = "share_slug", unique = true, length = 64)
    private String shareSlug;

    @Column(name = "share_enabled", nullable = false)
    private boolean shareEnabled = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private GroupStatus status = GroupStatus.ACTIVE;

    @Enumerated(EnumType.STRING)
    @Column(name = "moderation_status", nullable = false, length = 30)
    private ModerationStatus moderationStatus = ModerationStatus.NORMAL;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Long getDestinationId() { return destinationId; }
    public void setDestinationId(Long destinationId) { this.destinationId = destinationId; }
    public String getDestinationLabel() { return destinationLabel; }
    public void setDestinationLabel(String destinationLabel) { this.destinationLabel = destinationLabel; }
    public LocalDate getArrivalDate() { return arrivalDate; }
    public void setArrivalDate(LocalDate arrivalDate) { this.arrivalDate = arrivalDate; }
    public LocalDate getDepartureDate() { return departureDate; }
    public void setDepartureDate(LocalDate departureDate) { this.departureDate = departureDate; }
    public String getPreferredLanguage() { return preferredLanguage; }
    public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }
    public GroupVisibility getVisibility() { return visibility; }
    public void setVisibility(GroupVisibility visibility) { this.visibility = visibility; }
    public boolean isJoinApprovalRequired() { return joinApprovalRequired; }
    public void setJoinApprovalRequired(boolean joinApprovalRequired) { this.joinApprovalRequired = joinApprovalRequired; }
    public String getOrganizerContactPreference() { return organizerContactPreference; }
    public void setOrganizerContactPreference(String organizerContactPreference) { this.organizerContactPreference = organizerContactPreference; }
    public String getTravelNotes() { return travelNotes; }
    public void setTravelNotes(String travelNotes) { this.travelNotes = travelNotes; }
    public int getMaxMembers() { return maxMembers; }
    public void setMaxMembers(int maxMembers) { this.maxMembers = maxMembers; }
    public String getShareSlug() { return shareSlug; }
    public void setShareSlug(String shareSlug) { this.shareSlug = shareSlug; }
    public boolean isShareEnabled() { return shareEnabled; }
    public void setShareEnabled(boolean shareEnabled) { this.shareEnabled = shareEnabled; }
    public GroupStatus getStatus() { return status; }
    public void setStatus(GroupStatus status) { this.status = status; }
    public ModerationStatus getModerationStatus() { return moderationStatus; }
    public void setModerationStatus(ModerationStatus moderationStatus) { this.moderationStatus = moderationStatus; }
    public UUID getCreatedBy() { return createdBy; }
    public void setCreatedBy(UUID createdBy) { this.createdBy = createdBy; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
