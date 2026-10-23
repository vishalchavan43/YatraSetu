package com.yatrasetu.service;

import com.yatrasetu.config.YatraSetuProperties;
import com.yatrasetu.domain.entity.*;
import com.yatrasetu.domain.enums.DomainEnums.*;
import com.yatrasetu.repository.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class StartupBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(StartupBootstrapRunner.class);

    private final YatraSetuProperties props;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final NotificationPreferenceRepository prefRepository;
    private final RoleRepository roleRepository;
    private final PilgrimageEventRepository eventRepository;
    private final DestinationRepository destinationRepository;
    private final FacilityRepository facilityRepository;
    private final AnnouncementRepository announcementRepository;
    private final FaqRepository faqRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditAndAnalyticsService auditService;

    public StartupBootstrapRunner(
            YatraSetuProperties props,
            UserRepository userRepository,
            UserProfileRepository profileRepository,
            NotificationPreferenceRepository prefRepository,
            RoleRepository roleRepository,
            PilgrimageEventRepository eventRepository,
            DestinationRepository destinationRepository,
            FacilityRepository facilityRepository,
            AnnouncementRepository announcementRepository,
            FaqRepository faqRepository,
            PasswordEncoder passwordEncoder,
            AuditAndAnalyticsService auditService) {
        this.props = props;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.prefRepository = prefRepository;
        this.roleRepository = roleRepository;
        this.eventRepository = eventRepository;
        this.destinationRepository = destinationRepository;
        this.facilityRepository = facilityRepository;
        this.announcementRepository = announcementRepository;
        this.faqRepository = faqRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        bootstrapInitialAdminIfConfigured();
        if (props.seedSampleData()) {
            seedDevelopmentSampleContentIfEmpty();
        }
    }

    private void bootstrapInitialAdminIfConfigured() {
        var adminCfg = props.bootstrapAdmin();
        if (adminCfg == null || adminCfg.email() == null || adminCfg.email().isBlank()
                || adminCfg.password() == null || adminCfg.password().isBlank()) {
            log.info("No YATRASETU_ADMIN_EMAIL / YATRASETU_ADMIN_PASSWORD configured for startup bootstrap.");
            return;
        }
        String email = adminCfg.email().trim().toLowerCase();
        RoleEntity adminRole = roleRepository.findByName("ROLE_ADMIN").orElseThrow();
        RoleEntity pilgrimRole = roleRepository.findByName("ROLE_PILGRIM").orElseThrow();

        var existingOpt = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(email);
        if (existingOpt.isPresent()) {
            UserEntity existing = existingOpt.get();
            if (existing.getRoles().add(adminRole)) {
                userRepository.save(existing);
                auditService.logSystemOrUserAction(existing.getId(), email, "ADMIN_ROLE_BOOTSTRAPPED", "USER",
                        existing.getId().toString(), "Promoted configured bootstrap user to ROLE_ADMIN");
            }
            return;
        }

        UserEntity admin = new UserEntity();
        admin.setId(UUID.randomUUID());
        admin.setEmail(email);
        admin.setPasswordHash(passwordEncoder.encode(adminCfg.password()));
        admin.setDisplayName(adminCfg.displayName() == null || adminCfg.displayName().isBlank()
                ? "Platform Administrator" : adminCfg.displayName().trim());
        admin.setPreferredLanguage("en");
        admin.setEmailVerified(true);
        admin.getRoles().add(pilgrimRole);
        admin.getRoles().add(adminRole);
        userRepository.save(admin);

        UserProfileEntity profile = new UserProfileEntity();
        profile.setUserId(admin.getId());
        profileRepository.save(profile);

        NotificationPreferenceEntity prefs = new NotificationPreferenceEntity();
        prefs.setUserId(admin.getId());
        prefRepository.save(prefs);

        auditService.logSystemOrUserAction(admin.getId(), email, "ADMIN_BOOTSTRAPPED", "USER",
                admin.getId().toString(), "Created initial administrator via environment bootstrap");
        log.info("Bootstrapped initial administrator account for '{}'", email);
    }

    private void seedDevelopmentSampleContentIfEmpty() {
        if (destinationRepository.count() > 0) {
            return;
        }
        log.info("Seeding clearly labeled SAMPLE development data (YATRASETU_SEED_SAMPLE_DATA=true)...");

        Long eventId = eventRepository.findBySlug("nashik-trimbakeshwar-2027")
                .map(PilgrimageEventEntity::getId).orElse(null);

        // Seed 5 real geographic Nashik-Trimbakeshwar pilgrimage landmarks clearly tagged as sample directory entries
        DestinationEntity ramkund = saveDestination(eventId,
                "ramkund-panchavati-nashik",
                "Ramkund & Godavari Ghat Corridor (Panchavati)",
                "रामकुंड और गोदावरी घाट परिसर (पंचवटी)",
                "रामकुंड आणि गोदावरी घाट परिसर (पंचवटी)",
                "Historic Godavari riverfront ghat zone in Panchavati, Nashik used for sacred स्नान (snan) and rituals.",
                "Ramkund in Panchavati lies along the Godavari River in central Nashik. During Simhastha Kumbh Mela periods, pedestrian movement, barricade routes, and bathing windows are regulated by local civil administration. Sample entry — verify active Kumbh Mela route maps before publishing in production.",
                "Panchavati Riverfront, Godavari Ghat, Nashik, Maharashtra",
                "Nashik",
                new BigDecimal("20.006300"), new BigDecimal("73.792000"),
                "Expect one-way pedestrian corridors on peak days. Carry footwear bags and pre-arrange an outer fallback meeting point.",
                "Riverfront steps can be wet and slippery; step-free drop-off zones vary when traffic diversions are active.",
                "Sample Geographic Reference (Verify with Official Kumbh Administration before launch)");

        DestinationEntity trimbak = saveDestination(eventId,
                "trimbakeshwar-jyotirlinga-town",
                "Trimbakeshwar Jyotirlinga Temple Town & Kushavarta Tirtha",
                "त्र्यंबकेश्वर ज्योतिर्लिंग एवं कुशावर्त तीर्थ",
                "त्र्यंबकेश्वर ज्योतिर्लिंग आणि कुशावर्त तीर्थ",
                "Sacred Jyotirlinga town located roughly 28–30 km west of Nashik city near the Brahmagiri foothills.",
                "Trimbakeshwar sits near the origin region of the Godavari at Brahmagiri Hills and hosts both the historic Trimbakeshwar Shiva Temple and Kushavarta Tirtha. Sample entry — verify darshan queue rules, shuttle boarding points, and road diversions before launch.",
                "Trimbakeshwar Town, Nashik District, Maharashtra",
                "Trimbakeshwar",
                new BigDecimal("19.932200"), new BigDecimal("73.530700"),
                "Allow substantial buffer time for road transit between Nashik city and Trimbakeshwar during festival weeks.",
                "Queue complexes involve long standing stretches; senior pilgrims should check dedicated assistance counters on arrival.",
                "Sample Geographic Reference (Verify with Temple Trust / District Notices)");

        DestinationEntity kalaram = saveDestination(eventId,
                "kalaram-mandir-panchavati",
                "Shree Kalaram Mandir Precinct (Panchavati)",
                "श्री कालाराम मंदिर परिसर (पंचवटी)",
                "श्री काळाराम मंदिर परिसर (पंचवटी)",
                "Black-stone heritage temple precinct in Panchavati within walking distance of the Godavari ghats.",
                "Located in old Panchavati east of Ramkund, surrounded by narrow heritage lanes. Sample entry — confirm queue entry gates and footwear stand locations closer to 2027.",
                "Panchavati, Nashik, Maharashtra",
                "Nashik",
                new BigDecimal("20.008000"), new BigDecimal("73.796300"),
                "Lanes around the precinct are narrow; avoid bringing large luggage trolleys into the inner lanes.",
                "Stone steps at entrance gates; verify local assistance arrangements on site.",
                "Sample Geographic Reference");

        DestinationEntity tapovan = saveDestination(eventId,
                "tapovan-kapila-sangam-nashik",
                "Tapovan & Kapila–Godavari Sangam Zone",
                "तपोवन संगम परिसर (नाशिक)",
                "तपोवन संगम परिसर (नाशिक)",
                "Downstream riverfront precinct associated with sadhugram and congregation grounds in Nashik.",
                "Tapovan lies east of Panchavati along the Godavari banks. Sample entry — exact sector layouts and public entry gates must be updated from official Mela notices when published.",
                "Tapovan Link Road Area, Nashik, Maharashtra",
                "Nashik",
                new BigDecimal("20.004100"), new BigDecimal("73.812400"),
                "Large open walking distances; carry sun protection, drinking water, and offline landmark notes.",
                "Open ground pathways; check paved corridor maps once published.",
                "Sample Geographic Reference");

        // Seed sample facilities covering all 13 directory categories clearly flagged `sampleData = true`
        saveFacility(ramkund.getId(), "[Sample] Panchavati Heritage Temple Cluster Info Point", FacilityCategory.TEMPLE_RELIGIOUS,
                "Sample religious landmark directory entry in Panchavati. Replace with verified temple trust timings before launch.",
                "Panchavati Ghat Precinct, Nashik", "Nashik", new BigDecimal("20.006800"), new BigDecimal("73.793100"), null, "Stone steps near ghat");

        saveFacility(ramkund.getId(), "[Sample] Nashik Road Railway Station Reference", FacilityCategory.RAILWAY_STATION,
                "Primary broad-gauge railway station serving Nashik city (~9–10 km from Panchavati). Verify special train platforms and shuttle bays via official Indian Railways / NTES notices.",
                "Nashik Road, Nashik, Maharashtra", "Nashik", new BigDecimal("19.951600"), new BigDecimal("73.841400"), "139 (Indian Railways National Enquiry)", "Ramps and escalators on main platforms — verify festival crowd routing");

        saveFacility(ramkund.getId(), "[Sample] Nashik CBS / Mahamarg Bus Terminus Reference", FacilityCategory.BUS_STATION,
                "Reference intercity/city bus hub in Nashik. During Kumbh Mela periods, temporary outer satellite bus stands are typically designated — update with official MSRTC notices.",
                "Old Agra Road / CBS Area, Nashik", "Nashik", new BigDecimal("19.997500"), new BigDecimal("73.784800"), null, "Ground-level bays");

        saveFacility(trimbak.getId(), "[Sample] Nashik–Trimbakeshwar Shuttle Corridor Info", FacilityCategory.PUBLIC_TRANSPORT,
                "Sample public transport guidance record for city/inter-town shuttle buses. Do NOT rely on sample data for live schedules — publish verified MSRTC / Citilinc routes when announced.",
                "Trimbak Road Corridor, Nashik District", "Trimbakeshwar", new BigDecimal("19.934000"), new BigDecimal("73.534500"), null, "Check low-floor bus availability");

        saveFacility(trimbak.getId(), "[Sample] Outer Hold-Up Parking Reference Zone", FacilityCategory.PARKING_AREA,
                "Sample placeholder illustrating how administrators map outer vehicle parking zones once traffic police publish official sector parking maps.",
                "Outer Approach Road, Trimbakeshwar (Sample)", "Trimbakeshwar", new BigDecimal("19.936500"), new BigDecimal("73.541000"), null, "Shuttle transfer point sample");

        saveFacility(ramkund.getId(), "[Sample] District Civil Hospital Reference (Nashik)", FacilityCategory.MEDICAL_FACILITY,
                "Public hospital landmark reference in Nashik. Add verified Mela first-aid posts and sector medical tents once announced by health authorities.",
                "Trimbak Road, Nashik", "Nashik", new BigDecimal("19.998900"), new BigDecimal("73.781200"), "108 / 112 (Emergency Helpline)", "Emergency ramp access");

        saveFacility(ramkund.getId(), "[Sample] Ghat Approach Sanitation Block Marker", FacilityCategory.PUBLIC_TOILET,
                "Sample sanitation directory entry demonstrating how verified toilet blocks and accessible washrooms are listed by sector.",
                "Panchavati Outer Approach (Sample)", "Nashik", new BigDecimal("20.005200"), new BigDecimal("73.790500"), null, "Sample entry — mark wheelchair-accessible cubicles when verified");

        saveFacility(ramkund.getId(), "[Sample] Filtered Drinking Water Kiosk Marker", FacilityCategory.DRINKING_WATER,
                "Sample drinking water point record for testing search and category filters. Replace with verified municipal water stations.",
                "Godavari Promenade Approach (Sample)", "Nashik", new BigDecimal("20.005900"), new BigDecimal("73.791200"), null, "Paved approach sample");

        saveFacility(tapovan.getId(), "[Sample] Pilgrim Rest Shade & Anna-Chhatra Info Slot", FacilityCategory.FOOD_REST,
                "Sample food and shaded rest area listing. Only publish community kitchens or rest pandals verified by platform administrators.",
                "Tapovan Approach Area (Sample)", "Nashik", new BigDecimal("20.004500"), new BigDecimal("73.811000"), null, "Ground seating shade sample");

        saveFacility(kalaram.getId(), "[Sample] Dharamshala & Accommodation Guidance Entry", FacilityCategory.ACCOMMODATION_INFO,
                "Sample accommodation guidance record. YatraSetu does not claim live room availability — always confirm bookings directly with verified hosts or official portals.",
                "Panchavati / Nashik City (Sample)", "Nashik", new BigDecimal("20.007400"), new BigDecimal("73.795000"), null, "Check elevator / ground-floor room availability directly");

        saveFacility(ramkund.getId(), "[Sample] Pilgrim Assistance & Lost-and-Found Desk Slot", FacilityCategory.HELP_DESK,
                "Sample help desk directory template ready for official Mela control desk locations once published.",
                "Panchavati Entry Plaza (Sample)", "Nashik", new BigDecimal("20.006900"), new BigDecimal("73.790200"), null, "Multilingual signage recommended");

        saveFacility(ramkund.getId(), "India National Emergency Response Number (112)", FacilityCategory.VERIFIED_EMERGENCY_RESOURCE,
                "Pan-India integrated emergency response helpline (Police, Fire, Medical). Supplement with local Nashik district control room numbers once verified.",
                "Pan-India / Maharashtra Emergency Response", "Nashik", null, null, "112", "Voice & emergency response support");

        saveFacility(trimbak.getId(), "[Sample] Senior Citizen & Mobility Assistance Guidance", FacilityCategory.ACCESSIBILITY_INFO,
                "Sample accessibility resource entry for documenting wheelchair pick-up points, shaded rest benches, and priority queue rules when officially published.",
                "Trimbakeshwar Precinct Approach (Sample)", "Trimbakeshwar", new BigDecimal("19.932800"), new BigDecimal("73.531800"), null, "Sample step-free notes template");

        // Sample Announcements (explicitly marked `sampleData = true` and `SAMPLE_UNVERIFIED`)
        saveAnnouncement("[Sample Guidance] Pre-Arrange Primary & Outer Fallback Meeting Points",
                "High pilgrim density near riverfront ghats can cause temporary mobile network congestion. Before entering ghat sectors, every group should agree on (1) an exact check-in time window and (2) an outer fallback landmark outside one-way barricades. This is sample platform preparation guidance — not a government advisory.",
                AnnouncementCategory.TRAVEL_GUIDANCE, "YatraSetu Sample Preparation Guide");

        saveAnnouncement("[Sample Notice] Verify Official 2027 Bathing Dates & Traffic Plans Before Travel",
                "YatraSetu does not invent or speculate on official Simhastha Kumbh Mela dates, shahi snan timings, or police traffic diversions. Administrators can publish sourced advisories with direct official links here as notices are released.",
                AnnouncementCategory.PUBLIC_ADVISORIES, "YatraSetu Editorial Policy Notice");

        saveAnnouncement("[Sample Update] Offline Checklist & Low-Connectivity Readiness",
                "Install YatraSetu to your home screen as a Progressive Web App (PWA) before traveling so previously opened public guides and your cached personal checklist remain readable when connectivity drops.",
                AnnouncementCategory.GENERAL_INFORMATION, "YatraSetu Product Guide");

        // Published FAQs
        saveFaq("Is YatraSetu an official government Kumbh Mela website or app?",
                "No. YatraSetu is an independent, free digital companion built to help families and pilgrimage groups coordinate itineraries, checklists, and meeting points. Always verify official dates, routes, and safety directives from official government channels.",
                "Trust & Safety", 1);
        saveFaq("Does YatraSetu cost money to create or join a pilgrimage group?",
                "No. Creating groups, inviting family members or fellow pilgrims, managing itineraries, maintaining checklists, and reading public travel guidance are completely free.",
                "General", 2);
        saveFaq("How do private group invitations keep our family's plans safe?",
                "Groups are private by default and use random, non-sequential invitation codes and links that organizers can set to expire, limit by count, or revoke anytime. You can also turn on Organizer Approval so every join request is reviewed first.",
                "Privacy & Groups", 3);
        saveFaq("Do I need to enter names, phone numbers, or birthdates of children traveling with me?",
                "No. YatraSetu deliberately avoids collecting personal details of minors. Group members can simply indicate an optional number of accompanying family members for headcount planning.",
                "Privacy & Groups", 4);
        saveFaq("Does YatraSetu work if mobile internet is weak or offline?",
                "Previously loaded public pages and your cached personal checklist remain viewable offline when installed as a PWA. Actions that coordinate across people—such as creating groups, accepting invites, or publishing updates—require an internet connection.",
                "Offline & PWA", 5);

        // Development-only sample accounts (NEVER seeded when YATRASETU_SEED_SAMPLE_DATA=false in prod!)
        RoleEntity pilgrimRole = roleRepository.findByName("ROLE_PILGRIM").orElseThrow();
        RoleEntity organizerRole = roleRepository.findByName("ROLE_ORGANIZER").orElseThrow();
        createDevAccountIfAbsent("pilgrim.dev@yatrasetu.local", "DevPilgrim#2027!", "Aarav Kulkarni (Dev Sample)", java.util.Set.of(pilgrimRole));
        createDevAccountIfAbsent("organizer.dev@yatrasetu.local", "DevOrganizer#2027!", "Meera Deshmukh (Dev Sample)", java.util.Set.of(pilgrimRole, organizerRole));
    }

    private DestinationEntity saveDestination(Long eventId, String slug, String name, String nameHi, String nameMr,
                                              String summary, String desc, String location, String city,
                                              BigDecimal lat, BigDecimal lon, String visitNotes, String accessNotes, String source) {
        DestinationEntity d = new DestinationEntity();
        d.setEventId(eventId);
        d.setSlug(slug);
        d.setName(name);
        d.setNameHi(nameHi);
        d.setNameMr(nameMr);
        d.setSummary(summary);
        d.setDescription(desc);
        d.setLocationText(location);
        d.setCity(city);
        d.setLatitude(lat);
        d.setLongitude(lon);
        d.setVisitingNotes(visitNotes);
        d.setAccessibilityNotes(accessNotes);
        d.setSourceName(source);
        d.setVerificationStatus(VerificationStatus.SAMPLE_UNVERIFIED);
        d.setPublicationStatus(PublicationStatus.PUBLISHED);
        d.setSampleData(true);
        return destinationRepository.save(d);
    }

    private void saveFacility(Long destId, String name, FacilityCategory cat, String desc, String addr, String city,
                              BigDecimal lat, BigDecimal lon, String contact, String access) {
        FacilityEntity f = new FacilityEntity();
        f.setDestinationId(destId);
        f.setName(name);
        f.setCategory(cat);
        f.setDescription(desc);
        f.setAddressText(addr);
        f.setCity(city);
        f.setLatitude(lat);
        f.setLongitude(lon);
        f.setVerifiedContact(contact);
        f.setAccessibilityDetails(access);
        f.setSourceName("Development Sample Seed — Verify Before Production");
        f.setVerificationStatus(cat == FacilityCategory.VERIFIED_EMERGENCY_RESOURCE
                ? VerificationStatus.PUBLIC_SOURCE_VERIFIED : VerificationStatus.SAMPLE_UNVERIFIED);
        if (cat == FacilityCategory.VERIFIED_EMERGENCY_RESOURCE) {
            f.setLastVerifiedAt(Instant.now());
            f.setSampleData(false);
            f.setSourceName("India Emergency Response Support System (112.gov.in)");
            f.setSourceUrl("https://112.gov.in");
        } else {
            f.setSampleData(true);
        }
        f.setPublicationStatus(PublicationStatus.PUBLISHED);
        facilityRepository.save(f);
    }

    private void saveAnnouncement(String title, String content, AnnouncementCategory cat, String source) {
        AnnouncementEntity a = new AnnouncementEntity();
        a.setTitle(title);
        a.setContent(content);
        a.setCategory(cat);
        a.setPublicationDate(Instant.now());
        a.setSourceName(source);
        a.setVerificationStatus(VerificationStatus.SAMPLE_UNVERIFIED);
        a.setPublicationStatus(PublicationStatus.PUBLISHED);
        a.setSampleData(true);
        announcementRepository.save(a);
    }

    private void saveFaq(String q, String ans, String cat, int order) {
        FaqEntity f = new FaqEntity();
        f.setQuestion(q);
        f.setAnswer(ans);
        f.setCategory(cat);
        f.setDisplayOrder(order);
        f.setSourceName("YatraSetu Platform Documentation");
        f.setVerificationStatus(VerificationStatus.ADMIN_REVIEWED);
        f.setPublicationStatus(PublicationStatus.PUBLISHED);
        f.setSampleData(false);
        faqRepository.save(f);
    }

    private void createDevAccountIfAbsent(String email, String rawPass, String displayName, java.util.Set<RoleEntity> roles) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        UserEntity u = new UserEntity();
        u.setId(UUID.randomUUID());
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPass));
        u.setDisplayName(displayName);
        u.setPreferredLanguage("en");
        u.setEmailVerified(true);
        u.getRoles().addAll(roles);
        userRepository.save(u);

        UserProfileEntity p = new UserProfileEntity();
        p.setUserId(u.getId());
        profileRepository.save(p);

        NotificationPreferenceEntity pref = new NotificationPreferenceEntity();
        pref.setUserId(u.getId());
        prefRepository.save(pref);
    }
}
