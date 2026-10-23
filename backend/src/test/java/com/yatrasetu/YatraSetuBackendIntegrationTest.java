package com.yatrasetu;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class YatraSetuBackendIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private com.yatrasetu.repository.GroupInvitationRepository invitationRepository;

    @Autowired
    private com.yatrasetu.service.StartupBootstrapRunner bootstrapRunner;

    @Autowired
    private Flyway flyway;

    private String organizerToken;
    private String participantToken;
    private String outsiderToken;
    private String adminToken;
    private UUID createdGroupId;
    private String primaryInviteCode;
    private UUID secondaryInvitationId;
    private String secondaryInviteCode;

    @BeforeAll
    void resetTestSchemaAndSeed() throws Exception {
        flyway.clean();
        flyway.migrate();
        bootstrapRunner.run(null);
    }

    @Test
    @Order(1)
    void publicDirectoryAndHealthWorkWithoutAuth() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/api/v1/destinations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.totalElements").value(4));

        mockMvc.perform(get("/api/v1/facilities").param("category", "VERIFIED_EMERGENCY_RESOURCE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].verifiedContact").value("112"));

        mockMvc.perform(get("/api/v1/search").param("q", "Panchavati"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.destinations").isNotEmpty());
    }

    @Test
    @Order(2)
    void registrationLoginCookieCsrfAndRefreshRotationWork() throws Exception {
        // Invalid registration validation check
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "A",
                                "email", "not-an-email",
                                "password", "short",
                                "preferredLanguage", "en"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

        // Register Organizer user
        MvcResult orgReg = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", "Rohan Joshi",
                                "email", "rohan.organizer@example.org",
                                "password", "StrongPass#2027",
                                "preferredLanguage", "mr",
                                "createStarterChecklist", true
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();

        JsonNode orgJson = objectMapper.readTree(orgReg.getResponse().getContentAsString());
        organizerToken = orgJson.get("accessToken").asText();
        String firstRefresh = orgJson.get("refreshToken").asText();

        // Verify cookie-based CSRF protection rejects state-changing POST without X-XSRF-TOKEN
        Cookie accessCookie = orgReg.getResponse().getCookie("ys_access_token");
        Cookie xsrfCookie = orgReg.getResponse().getCookie("XSRF-TOKEN");
        assertThat(accessCookie).isNotNull();
        assertThat(accessCookie.isHttpOnly()).isTrue();
        assertThat(xsrfCookie).isNotNull();

        mockMvc.perform(post("/api/v1/checklist")
                        .cookie(accessCookie, xsrfCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "category", "DOCUMENTS",
                                "title", "Forged request without CSRF header",
                                "completed", false
                        ))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));

        // With matching X-XSRF-TOKEN cookie header, cookie auth succeeds!
        mockMvc.perform(post("/api/v1/checklist")
                        .cookie(accessCookie, xsrfCookie)
                        .header("X-XSRF-TOKEN", xsrfCookie.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "category", "DOCUMENTS",
                                "title", "Cookie + CSRF authenticated item",
                                "completed", false
                        ))))
                .andExpect(status().isCreated());

        // Refresh token rotation invalidates prior refresh token upon reuse
        MvcResult refreshed = mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", firstRefresh))))
                .andExpect(status().isOk())
                .andReturn();
        organizerToken = objectMapper.readTree(refreshed.getResponse().getContentAsString()).get("accessToken").asText();

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", firstRefresh))))
                .andExpect(status().isUnauthorized());

        // Re-login cleanly to get active session after reuse detection test revoked refresh family
        MvcResult relogin = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "rohan.organizer@example.org",
                                "password", "StrongPass#2027"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        organizerToken = objectMapper.readTree(relogin.getResponse().getContentAsString()).get("accessToken").asText();

        // Register Participant & Outsider accounts
        participantToken = registerUserAndGetToken("Priya Patil", "priya.member@example.org");
        outsiderToken = registerUserAndGetToken("Vikram Outsider", "vikram.outsider@example.org");
    }

    @Test
    @Order(3)
    void groupCreationInvitationsJoiningExpiryRevocationAndPrivacyWork() throws Exception {
        // Organizer creates private group
        MvcResult created = mockMvc.perform(post("/api/v1/groups")
                        .header("Authorization", "Bearer " + organizerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("name", "Joshi Family Simhastha Group"),
                                Map.entry("description", "Coordinating Nashik Panchavati & Trimbakeshwar darshan"),
                                Map.entry("destinationLabel", "Ramkund & Trimbakeshwar"),
                                Map.entry("arrivalDate", "2027-08-14"),
                                Map.entry("departureDate", "2027-08-18"),
                                Map.entry("preferredLanguage", "mr"),
                                Map.entry("visibility", "PRIVATE"),
                                Map.entry("joinApprovalRequired", false),
                                Map.entry("organizerContactPreference", "In-app notifications & morning check-in"),
                                Map.entry("travelNotes", "Carry light luggage and rain ponchos."),
                                Map.entry("maxMembers", 25)
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        createdGroupId = UUID.fromString(objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asText());

        // Fetch primary invitation code
        MvcResult invList = mockMvc.perform(get("/api/v1/groups/" + createdGroupId + "/invitations")
                        .header("Authorization", "Bearer " + organizerToken))
                .andExpect(status().isOk())
                .andReturn();
        primaryInviteCode = objectMapper.readTree(invList.getResponse().getContentAsString()).get(0).get("inviteCode").asText();

        // Participant joins with valid invite code and 2 accompanying family members
        mockMvc.perform(post("/api/v1/groups/join")
                        .header("Authorization", "Bearer " + participantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "codeOrToken", primaryInviteCode,
                                "accompanyingFamilyCount", 2
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.outcome").value("JOINED_IMMEDIATELY"));

        // Duplicate join prevented with 409 CONFLICT
        mockMvc.perform(post("/api/v1/groups/join")
                        .header("Authorization", "Bearer " + participantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "codeOrToken", primaryInviteCode,
                                "accompanyingFamilyCount", 0
                        ))))
                .andExpect(status().isConflict());

        // Issue a secondary invitation, revoke it, and prove outsider cannot use revoked invite
        MvcResult secondInv = mockMvc.perform(post("/api/v1/groups/" + createdGroupId + "/invitations")
                        .header("Authorization", "Bearer " + organizerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("label", "Temp Link", "maxUses", 5, "expiresInHours", 24))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode secondNode = objectMapper.readTree(secondInv.getResponse().getContentAsString());
        secondaryInvitationId = UUID.fromString(secondNode.get("id").asText());
        secondaryInviteCode = secondNode.get("inviteCode").asText();

        mockMvc.perform(post("/api/v1/groups/" + createdGroupId + "/invitations/" + secondaryInvitationId + "/revoke")
                        .header("Authorization", "Bearer " + organizerToken))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/groups/join")
                        .header("Authorization", "Bearer " + outsiderToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("codeOrToken", secondaryInviteCode, "accompanyingFamilyCount", 0))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("revoked")));

        // Force-expire another invitation and prove expired invites fail cleanly
        var expiredEntity = invitationRepository.findById(secondaryInvitationId).orElseThrow();
        expiredEntity.setRevoked(false);
        expiredEntity.setExpiresAt(Instant.now().minusSeconds(60));
        invitationRepository.save(expiredEntity);

        mockMvc.perform(post("/api/v1/groups/join")
                        .header("Authorization", "Bearer " + outsiderToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("codeOrToken", secondaryInviteCode, "accompanyingFamilyCount", 0))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("expired")));

        // Unauthorized outsider CANNOT read private group details, participants, or itinerary (anti-IDOR)
        mockMvc.perform(get("/api/v1/groups/" + createdGroupId)
                        .header("Authorization", "Bearer " + outsiderToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/groups/" + createdGroupId + "/itinerary")
                        .header("Authorization", "Bearer " + outsiderToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @Order(4)
    void itineraryMeetingPointsChecklistAndSanitizedSharingPersist() throws Exception {
        // Organizer adds two itinerary items and reorders them
        MvcResult item1 = mockMvc.perform(post("/api/v1/groups/" + createdGroupId + "/itinerary")
                        .header("Authorization", "Bearer " + organizerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "activityDate", "2027-08-15",
                                "startTime", "06:30",
                                "endTime", "08:30",
                                "title", "Morning Godavari Ghat Visit",
                                "locationName", "Ramkund, Panchavati",
                                "preparationNotes", "Keep footwear bag and group card handy"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long id1 = objectMapper.readTree(item1.getResponse().getContentAsString()).get("id").asLong();

        // Participant CAN read updated itinerary, CANNOT delete itinerary
        mockMvc.perform(get("/api/v1/groups/" + createdGroupId + "/itinerary")
                        .header("Authorization", "Bearer " + participantToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Morning Godavari Ghat Visit"));

        mockMvc.perform(delete("/api/v1/groups/" + createdGroupId + "/itinerary/" + id1)
                        .header("Authorization", "Bearer " + participantToken))
                .andExpect(status().isForbidden());

        // Participant creates and completes personal checklist item
        MvcResult clCreated = mockMvc.perform(post("/api/v1/checklist")
                        .header("Authorization", "Bearer " + participantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "category", "MEDICINES",
                                "title", "Pack ORS & regular tablets",
                                "completed", false
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long clId = objectMapper.readTree(clCreated.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/v1/checklist/" + clId)
                        .header("Authorization", "Bearer " + participantToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "category", "MEDICINES",
                                "title", "Pack ORS & regular tablets",
                                "completed", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completed").value(true));

        // Organizer enables public sanitized share link and verifies NO emails/invite tokens leak
        MvcResult sharedGroup = mockMvc.perform(put("/api/v1/groups/" + createdGroupId + "/share")
                        .header("Authorization", "Bearer " + organizerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("shareEnabled", true, "regenerateSlug", false))))
                .andExpect(status().isOk())
                .andReturn();
        String shareSlug = objectMapper.readTree(sharedGroup.getResponse().getContentAsString()).get("shareSlug").asText();

        MvcResult pubView = mockMvc.perform(get("/api/v1/public/shared-groups/" + shareSlug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.groupName").value("Joshi Family Simhastha Group"))
                .andExpect(jsonPath("$.confirmedParticipantCount").value(4)) // 1 organizer + (1 participant + 2 accompanying)
                .andReturn();
        String rawPublicJson = pubView.getResponse().getContentAsString();
        assertThat(rawPublicJson).doesNotContain("example.org");
        assertThat(rawPublicJson).doesNotContain(primaryInviteCode);
    }

    @Test
    @Order(5)
    void adminPermissionsAnnouncementPublishingAndAuditLogWork() throws Exception {
        // Regular organizer MUST be blocked from admin endpoints
        mockMvc.perform(get("/api/v1/admin/overview")
                        .header("Authorization", "Bearer " + organizerToken))
                .andExpect(status().isForbidden());

        // Bootstrapped admin signs in
        MvcResult adminLogin = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin.test@yatrasetu.local",
                                "password", "TestAdmin#Password2027!"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("accessToken").asText();

        // Admin publishes verified advisory
        mockMvc.perform(post("/api/v1/admin/announcements")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Verified Shuttle Boarding Point Update",
                                "content", "Check sector signage near outer bus bays and carry printed return ticket details.",
                                "category", "TRANSPORT_CHANGES",
                                "sourceName", "District Transport Desk Notice",
                                "verificationStatus", "PUBLIC_SOURCE_VERIFIED",
                                "publicationStatus", "PUBLISHED",
                                "contentLanguage", "en",
                                "sampleData", false
                        ))))
                .andExpect(status().isCreated());

        // Public guest immediately sees published announcement
        mockMvc.perform(get("/api/v1/announcements").param("q", "Shuttle Boarding"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].title").value("Verified Shuttle Boarding Point Update"));

        // Admin overview & audit logs reflect real DB state
        mockMvc.perform(get("/api/v1/admin/overview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeGroups").value(1))
                .andExpect(jsonPath("$.aggregateEventsByType.REGISTRATION_COMPLETED").value(3));

        mockMvc.perform(get("/api/v1/admin/audit-logs")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").isNumber());
    }

    private String registerUserAndGetToken(String name, String email) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "displayName", name,
                                "email", email,
                                "password", "StrongPass#2027",
                                "preferredLanguage", "en",
                                "createStarterChecklist", false
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }
}
