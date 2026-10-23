package com.yatrasetu.domain.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notification_preferences")
public class NotificationPreferenceEntity {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "in_app_group_updates", nullable = false)
    private boolean inAppGroupUpdates = true;

    @Column(name = "in_app_itinerary_changes", nullable = false)
    private boolean inAppItineraryChanges = true;

    @Column(name = "in_app_task_assignments", nullable = false)
    private boolean inAppTaskAssignments = true;

    @Column(name = "email_important_updates", nullable = false)
    private boolean emailImportantUpdates = false;

    @Column(name = "email_join_events", nullable = false)
    private boolean emailJoinEvents = false;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public boolean isInAppGroupUpdates() { return inAppGroupUpdates; }
    public void setInAppGroupUpdates(boolean inAppGroupUpdates) { this.inAppGroupUpdates = inAppGroupUpdates; }
    public boolean isInAppItineraryChanges() { return inAppItineraryChanges; }
    public void setInAppItineraryChanges(boolean inAppItineraryChanges) { this.inAppItineraryChanges = inAppItineraryChanges; }
    public boolean isInAppTaskAssignments() { return inAppTaskAssignments; }
    public void setInAppTaskAssignments(boolean inAppTaskAssignments) { this.inAppTaskAssignments = inAppTaskAssignments; }
    public boolean isEmailImportantUpdates() { return emailImportantUpdates; }
    public void setEmailImportantUpdates(boolean emailImportantUpdates) { this.emailImportantUpdates = emailImportantUpdates; }
    public boolean isEmailJoinEvents() { return emailJoinEvents; }
    public void setEmailJoinEvents(boolean emailJoinEvents) { this.emailJoinEvents = emailJoinEvents; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
