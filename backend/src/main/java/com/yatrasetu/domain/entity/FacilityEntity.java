package com.yatrasetu.domain.entity;

import com.yatrasetu.domain.enums.DomainEnums.FacilityCategory;
import com.yatrasetu.domain.enums.DomainEnums.PublicationStatus;
import com.yatrasetu.domain.enums.DomainEnums.VerificationStatus;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "facilities")
public class FacilityEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "destination_id")
    private Long destinationId;

    @Column(nullable = false, length = 220)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private FacilityCategory category;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "address_text", nullable = false, length = 350)
    private String addressText;

    @Column(nullable = false, length = 120)
    private String city;

    @Column(precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(precision = 9, scale = 6)
    private BigDecimal longitude;

    @Column(name = "verified_contact", length = 200)
    private String verifiedContact;

    @Column(name = "accessibility_details", length = 400)
    private String accessibilityDetails;

    @Column(name = "source_name", length = 220)
    private String sourceName;

    @Column(name = "source_url", length = 500)
    private String sourceUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 40)
    private VerificationStatus verificationStatus = VerificationStatus.SAMPLE_UNVERIFIED;

    @Column(name = "last_verified_at")
    private Instant lastVerifiedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "publication_status", nullable = false, length = 30)
    private PublicationStatus publicationStatus = PublicationStatus.DRAFT;

    @Column(name = "is_sponsored", nullable = false)
    private boolean sponsored = false;

    @Column(name = "sponsorship_disclosure", length = 300)
    private String sponsorshipDisclosure;

    @Column(name = "content_language", nullable = false, length = 10)
    private String contentLanguage = "en";

    @Column(name = "is_sample_data", nullable = false)
    private boolean sampleData = false;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Column(name = "created_by")
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getDestinationId() { return destinationId; }
    public void setDestinationId(Long destinationId) { this.destinationId = destinationId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public FacilityCategory getCategory() { return category; }
    public void setCategory(FacilityCategory category) { this.category = category; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getAddressText() { return addressText; }
    public void setAddressText(String addressText) { this.addressText = addressText; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public BigDecimal getLatitude() { return latitude; }
    public void setLatitude(BigDecimal latitude) { this.latitude = latitude; }
    public BigDecimal getLongitude() { return longitude; }
    public void setLongitude(BigDecimal longitude) { this.longitude = longitude; }
    public String getVerifiedContact() { return verifiedContact; }
    public void setVerifiedContact(String verifiedContact) { this.verifiedContact = verifiedContact; }
    public String getAccessibilityDetails() { return accessibilityDetails; }
    public void setAccessibilityDetails(String accessibilityDetails) { this.accessibilityDetails = accessibilityDetails; }
    public String getSourceName() { return sourceName; }
    public void setSourceName(String sourceName) { this.sourceName = sourceName; }
    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }
    public VerificationStatus getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(VerificationStatus verificationStatus) { this.verificationStatus = verificationStatus; }
    public Instant getLastVerifiedAt() { return lastVerifiedAt; }
    public void setLastVerifiedAt(Instant lastVerifiedAt) { this.lastVerifiedAt = lastVerifiedAt; }
    public PublicationStatus getPublicationStatus() { return publicationStatus; }
    public void setPublicationStatus(PublicationStatus publicationStatus) { this.publicationStatus = publicationStatus; }
    public boolean isSponsored() { return sponsored; }
    public void setSponsored(boolean sponsored) { this.sponsored = sponsored; }
    public String getSponsorshipDisclosure() { return sponsorshipDisclosure; }
    public void setSponsorshipDisclosure(String sponsorshipDisclosure) { this.sponsorshipDisclosure = sponsorshipDisclosure; }
    public String getContentLanguage() { return contentLanguage; }
    public void setContentLanguage(String contentLanguage) { this.contentLanguage = contentLanguage; }
    public boolean isSampleData() { return sampleData; }
    public void setSampleData(boolean sampleData) { this.sampleData = sampleData; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
    public UUID getCreatedBy() { return createdBy; }
    public void setCreatedBy(UUID createdBy) { this.createdBy = createdBy; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
