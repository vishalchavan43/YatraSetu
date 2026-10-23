package com.yatrasetu.domain.entity;

import com.yatrasetu.domain.enums.DomainEnums.TravelMode;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "user_plans")
public class UserPlanEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "destination_id")
    private Long destinationId;

    @Column(name = "destination_name", nullable = false, length = 200)
    private String destinationName;

    @Column(name = "arrival_date", nullable = false)
    private LocalDate arrivalDate;

    @Column(name = "departure_date", nullable = false)
    private LocalDate departureDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "travel_mode", nullable = false, length = 30)
    private TravelMode travelMode = TravelMode.INDIVIDUAL;

    @Column(name = "traveler_count", nullable = false)
    private int travelerCount = 1;

    @Column(name = "elderly_or_accessibility_needs", nullable = false)
    private boolean elderlyOrAccessibilityNeeds = false;

    @Column(name = "traveling_with_children", nullable = false)
    private boolean travelingWithChildren = false;

    @Column(name = "preferred_language", nullable = false, length = 10)
    private String preferredLanguage = "en";

    @Column(name = "accommodation_plan", length = 300)
    private String accommodationPlan;

    @Column(name = "transport_plan", length = 300)
    private String transportPlan;

    @Column(name = "preferences_notes", columnDefinition = "TEXT")
    private String preferencesNotes;

    @Column(name = "generated_recommendations_json", nullable = false, columnDefinition = "TEXT")
    private String generatedRecommendationsJson;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public Long getDestinationId() { return destinationId; }
    public void setDestinationId(Long destinationId) { this.destinationId = destinationId; }
    public String getDestinationName() { return destinationName; }
    public void setDestinationName(String destinationName) { this.destinationName = destinationName; }
    public LocalDate getArrivalDate() { return arrivalDate; }
    public void setArrivalDate(LocalDate arrivalDate) { this.arrivalDate = arrivalDate; }
    public LocalDate getDepartureDate() { return departureDate; }
    public void setDepartureDate(LocalDate departureDate) { this.departureDate = departureDate; }
    public TravelMode getTravelMode() { return travelMode; }
    public void setTravelMode(TravelMode travelMode) { this.travelMode = travelMode; }
    public int getTravelerCount() { return travelerCount; }
    public void setTravelerCount(int travelerCount) { this.travelerCount = travelerCount; }
    public boolean isElderlyOrAccessibilityNeeds() { return elderlyOrAccessibilityNeeds; }
    public void setElderlyOrAccessibilityNeeds(boolean elderlyOrAccessibilityNeeds) { this.elderlyOrAccessibilityNeeds = elderlyOrAccessibilityNeeds; }
    public boolean isTravelingWithChildren() { return travelingWithChildren; }
    public void setTravelingWithChildren(boolean travelingWithChildren) { this.travelingWithChildren = travelingWithChildren; }
    public String getPreferredLanguage() { return preferredLanguage; }
    public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }
    public String getAccommodationPlan() { return accommodationPlan; }
    public void setAccommodationPlan(String accommodationPlan) { this.accommodationPlan = accommodationPlan; }
    public String getTransportPlan() { return transportPlan; }
    public void setTransportPlan(String transportPlan) { this.transportPlan = transportPlan; }
    public String getPreferencesNotes() { return preferencesNotes; }
    public void setPreferencesNotes(String preferencesNotes) { this.preferencesNotes = preferencesNotes; }
    public String getGeneratedRecommendationsJson() { return generatedRecommendationsJson; }
    public void setGeneratedRecommendationsJson(String generatedRecommendationsJson) { this.generatedRecommendationsJson = generatedRecommendationsJson; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
