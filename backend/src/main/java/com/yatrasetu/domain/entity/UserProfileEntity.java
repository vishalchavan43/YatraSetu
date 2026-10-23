package com.yatrasetu.domain.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_profiles")
public class UserProfileEntity {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "home_city", length = 120)
    private String homeCity;

    @Column(name = "home_state", length = 120)
    private String homeState;

    @Column(name = "emergency_note", length = 400)
    private String emergencyNote;

    @Column(name = "dietary_notes", length = 300)
    private String dietaryNotes;

    @Column(name = "mobility_accessibility_needs", length = 400)
    private String mobilityAccessibilityNeeds;

    @Column(name = "share_contact_with_organizers", nullable = false)
    private boolean shareContactWithOrganizers = false;

    @Column(name = "optional_contact_phone", length = 30)
    private String optionalContactPhone;

    @Column(name = "default_accompanying_count", nullable = false)
    private int defaultAccompanyingCount = 0;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getHomeCity() { return homeCity; }
    public void setHomeCity(String homeCity) { this.homeCity = homeCity; }
    public String getHomeState() { return homeState; }
    public void setHomeState(String homeState) { this.homeState = homeState; }
    public String getEmergencyNote() { return emergencyNote; }
    public void setEmergencyNote(String emergencyNote) { this.emergencyNote = emergencyNote; }
    public String getDietaryNotes() { return dietaryNotes; }
    public void setDietaryNotes(String dietaryNotes) { this.dietaryNotes = dietaryNotes; }
    public String getMobilityAccessibilityNeeds() { return mobilityAccessibilityNeeds; }
    public void setMobilityAccessibilityNeeds(String mobilityAccessibilityNeeds) { this.mobilityAccessibilityNeeds = mobilityAccessibilityNeeds; }
    public boolean isShareContactWithOrganizers() { return shareContactWithOrganizers; }
    public void setShareContactWithOrganizers(boolean shareContactWithOrganizers) { this.shareContactWithOrganizers = shareContactWithOrganizers; }
    public String getOptionalContactPhone() { return optionalContactPhone; }
    public void setOptionalContactPhone(String optionalContactPhone) { this.optionalContactPhone = optionalContactPhone; }
    public int getDefaultAccompanyingCount() { return defaultAccompanyingCount; }
    public void setDefaultAccompanyingCount(int defaultAccompanyingCount) { this.defaultAccompanyingCount = defaultAccompanyingCount; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
