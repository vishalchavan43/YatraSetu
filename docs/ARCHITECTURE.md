# YatraSetu Architecture & Database Design

## 1. Architectural Decisions

1. **Multi-Pilgrimage Domain Core (`pilgrimage_events`)**:
   - Designed first for **Nashik–Trimbakeshwar Kumbh Mela 2027**, every destination links to `pilgrimage_events` (`slug`, `name`, `region`, `state`, `expected_year`) so administrators can launch Ujjain, Prayagraj, Haridwar, Pandharpur Wari, Sabarimala, or Char Dham directories without changing application code or schema.
2. **Trust & Content Verification Model**:
   - Every public directory entity (`destinations`, `facilities`, `announcements`, `faqs`) tracks `verification_status` (`SAMPLE_UNVERIFIED`, `COMMUNITY_SUBMITTED`, `ADMIN_REVIEWED`, `PUBLIC_SOURCE_VERIFIED`), `source_name`, `source_url`, `last_verified_at`, `content_language`, and `is_sample_data`.
   - Production configuration (`SPRING_PROFILES_ACTIVE=prod`) sets `yatrasetu.seed-sample-data=false` so unverified development samples are never published as live advisories.
3. **Hybrid Browser Security (`HttpOnly` Cookies + In-Memory Bearer + Server-Side Token Versioning)**:
   - Authentication issues short-lived signed JWT access tokens and rotated database-backed refresh tokens (`SHA-256` hashed in `refresh_tokens`).
   - Browser sessions receive `HttpOnly` cookies (`ys_access_token`, `ys_refresh_token`) alongside `SameSite` enforcement, strict CORS origin allowlisting, and `XSRF-TOKEN` double-submit CSRF validation when cookie authentication is used.
   - An in-memory `Authorization: Bearer` header fallback ensures seamless operation when deployed behind cross-origin hosts or embedded preview environments where strict third-party cookie partitioning applies.
   - `users.token_version` guarantees instant server-side revocation across all active sessions on password reset, password change, logout-all, or administrative suspension.
4. **Privacy-by-Design Group Coordination**:
   - Groups use UUID primary keys, random share slugs, and high-entropy `SecureRandom` invitation codes/tokens with expiration, max-use limits, revocation, and sliding-window rate limiting on join/auth endpoints.
   - Accompanying family counts (`0..25`) capture headcount without collecting children's personal data.
   - Publicly shareable group summaries (`/api/v1/public/shared-groups/{shareSlug}`) return a dedicated read-only projection stripped of member emails, phone numbers, invitation codes, and internal IDs.
5. **Graceful External Integrations**:
   - **Email**: Abstracted behind `NotificationEmailService`. When `YATRASETU_MAIL_ENABLED=false`, messages are recorded cleanly in development mode (`DEV_LOGGED` / `DISABLED_NO_SMTP`) without crashing or falsely claiming delivery.
   - **Maps**: Abstracted behind frontend `mapProvider.ts` (`osm` OpenStreetMap interactive embed + external navigation links by default, switchable via `VITE_MAP_PROVIDER`).
   - **Planner**: Deterministic rule engine generating categorized preparation checklists (`DOCUMENTS`, `MEDICINES`, `CLOTHING`, `TRANSPORT`, `ACCOMMODATION`, `COMMUNICATION`, `MEETING_ARRANGEMENTS`) tailored to duration, travel mode, accessibility needs, and season — requiring zero paid AI APIs.

---

## 2. Entity-Relationship Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : grants
    USERS ||--o| USER_PROFILES : owns
    USERS ||--o| NOTIFICATION_PREFERENCES : configures
    USERS ||--o{ REFRESH_TOKENS : holds
    USERS ||--o{ PILGRIMAGE_GROUPS : creates
    USERS ||--o{ GROUP_MEMBERSHIPS : participates
    USERS ||--o{ JOIN_REQUESTS : submits
    USERS ||--o{ CHECKLIST_ITEMS : tracks
    USERS ||--o{ USER_PLANS : saves
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ FEEDBACK : sends
    USERS ||--o{ CONTENT_REPORTS : files
    USERS ||--o{ AUDIT_LOGS : triggers

    PILGRIMAGE_EVENTS ||--o{ DESTINATIONS : groups
    DESTINATIONS ||--o{ FACILITIES : nearby
    DESTINATIONS ||--o{ PILGRIMAGE_GROUPS : targets
    DESTINATIONS ||--o{ USER_PLANS : plans_for

    PILGRIMAGE_GROUPS ||--o{ GROUP_MEMBERSHIPS : contains
    PILGRIMAGE_GROUPS ||--o{ GROUP_INVITATIONS : issues
    PILGRIMAGE_GROUPS ||--o{ JOIN_REQUESTS : receives
    PILGRIMAGE_GROUPS ||--o{ ITINERARY_ITEMS : schedules
    PILGRIMAGE_GROUPS ||--o{ GROUP_TASKS : coordinates
    PILGRIMAGE_GROUPS ||--o{ MEETING_POINTS : defines

    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar display_name
        varchar preferred_language
        boolean email_verified
        int token_version
        boolean active
        timestamptz deleted_at
        timestamptz created_at
    }
    USER_PROFILES {
        uuid user_id PK,FK
        varchar home_city
        varchar home_state
        boolean share_contact_with_organizers
        varchar optional_contact_phone
        int default_accompanying_count
    }
    PILGRIMAGE_EVENTS {
        bigserial id PK
        varchar slug UK
        varchar name
        varchar region
        varchar state
        int expected_year
        boolean active
    }
    DESTINATIONS {
        bigserial id PK
        bigint event_id FK
        varchar slug UK
        varchar name
        varchar location_text
        numeric latitude
        numeric longitude
        varchar verification_status
        varchar publication_status
        boolean is_sample_data
    }
    FACILITIES {
        bigserial id PK
        bigint destination_id FK
        varchar name
        varchar category
        varchar address_text
        varchar verification_status
        varchar publication_status
        boolean is_sample_data
    }
    ANNOUNCEMENTS {
        bigserial id PK
        varchar title
        varchar category
        timestamptz publication_date
        timestamptz expiration_date
        varchar source_name
        varchar verification_status
        varchar publication_status
    }
    FAQS {
        bigserial id PK
        varchar question
        text answer
        varchar category
        varchar publication_status
    }
    PILGRIMAGE_GROUPS {
        uuid id PK
        varchar name
        bigint destination_id FK
        date arrival_date
        date departure_date
        varchar visibility
        boolean join_approval_required
        varchar share_slug UK
        varchar status
        varchar moderation_status
        uuid created_by FK
    }
    GROUP_MEMBERSHIPS {
        bigserial id PK
        uuid group_id FK
        uuid user_id FK
        varchar role
        varchar participation_status
        varchar confirmation_status
        int accompanying_family_count
    }
    GROUP_INVITATIONS {
        uuid id PK
        uuid group_id FK
        varchar invite_code UK
        varchar invite_token UK
        int max_uses
        int use_count
        timestamptz expires_at
        boolean revoked
    }
    JOIN_REQUESTS {
        bigserial id PK
        uuid group_id FK
        uuid user_id FK
        varchar status
        uuid reviewed_by FK
    }
    ITINERARY_ITEMS {
        bigserial id PK
        uuid group_id FK
        date activity_date
        time start_time
        varchar title
        varchar location_name
        int sort_order
    }
    GROUP_TASKS {
        bigserial id PK
        uuid group_id FK
        varchar category
        varchar title
        uuid assigned_to_user_id FK
        boolean completed
    }
    MEETING_POINTS {
        bigserial id PK
        uuid group_id FK
        varchar name
        varchar address_text
        numeric latitude
        numeric longitude
        boolean is_fallback_point
    }
    USER_PLANS {
        bigserial id PK
        uuid user_id FK
        varchar title
        date arrival_date
        date departure_date
        varchar travel_mode
    }
    CHECKLIST_ITEMS {
        bigserial id PK
        uuid user_id FK
        varchar category
        varchar title
        boolean completed
    }
    NOTIFICATIONS {
        bigserial id PK
        uuid user_id FK
        varchar type
        varchar title
        timestamptz read_at
        varchar email_status
    }
    FEEDBACK {
        bigserial id PK
        uuid user_id FK
        varchar category
        varchar subject
        varchar status
    }
    CONTENT_REPORTS {
        bigserial id PK
        uuid reporter_user_id FK
        varchar target_type
        varchar target_id
        varchar reason
        varchar status
    }
    AUDIT_LOGS {
        bigserial id PK
        uuid actor_user_id FK
        varchar action
        varchar entity_type
        varchar entity_id
        timestamptz created_at
    }
    APPLICATION_SETTINGS {
        varchar setting_key PK
        text setting_value
        varchar category
        boolean public_visible
    }
```
