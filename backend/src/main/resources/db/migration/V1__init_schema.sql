-- =============================================================================
-- YatraSetu V1 Database Schema Migration (PostgreSQL)
-- Normalized multi-pilgrimage schema with strict integrity & audit controls
-- =============================================================================

-- 1. Roles & Users
CREATE TABLE roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(40) NOT NULL UNIQUE,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(200) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(120) NOT NULL,
    preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    email_verification_token_hash VARCHAR(128),
    email_verification_expires_at TIMESTAMPTZ,
    password_reset_token_hash VARCHAR(128),
    password_reset_expires_at TIMESTAMPTZ,
    token_version INTEGER NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    deleted_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email_lower ON users (LOWER(email));
CREATE INDEX idx_users_active ON users (active) WHERE deleted_at IS NULL;

CREATE TABLE user_roles (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    home_city VARCHAR(120),
    home_state VARCHAR(120),
    emergency_note VARCHAR(400),
    dietary_notes VARCHAR(300),
    mobility_accessibility_needs VARCHAR(400),
    share_contact_with_organizers BOOLEAN NOT NULL DEFAULT FALSE,
    optional_contact_phone VARCHAR(30),
    default_accompanying_count INTEGER NOT NULL DEFAULT 0 CHECK (default_accompanying_count >= 0 AND default_accompanying_count <= 25),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    replaced_by_hash VARCHAR(128),
    user_agent VARCHAR(255),
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens (user_id);

-- 2. Pilgrimage Events & Public Information Directory
CREATE TABLE pilgrimage_events (
    id BIGSERIAL PRIMARY KEY,
    slug VARCHAR(120) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    region VARCHAR(160) NOT NULL,
    state VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    expected_year INTEGER,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    is_sample_data BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE destinations (
    id BIGSERIAL PRIMARY KEY,
    event_id BIGINT REFERENCES pilgrimage_events(id) ON DELETE SET NULL,
    slug VARCHAR(140) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    name_hi VARCHAR(200),
    name_mr VARCHAR(200),
    summary VARCHAR(500) NOT NULL,
    description TEXT NOT NULL,
    location_text VARCHAR(350) NOT NULL,
    city VARCHAR(120) NOT NULL,
    latitude NUMERIC(9, 6),
    longitude NUMERIC(9, 6),
    visiting_notes TEXT,
    accessibility_notes TEXT,
    source_name VARCHAR(220),
    source_url VARCHAR(500),
    verification_status VARCHAR(40) NOT NULL DEFAULT 'SAMPLE_UNVERIFIED',
    last_verified_at TIMESTAMPTZ,
    publication_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    content_language VARCHAR(10) NOT NULL DEFAULT 'en',
    is_sample_data BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_destinations_pub_status ON destinations (publication_status) WHERE deleted_at IS NULL;
CREATE INDEX idx_destinations_city ON destinations (city);
CREATE INDEX idx_destinations_event ON destinations (event_id);

CREATE TABLE facilities (
    id BIGSERIAL PRIMARY KEY,
    destination_id BIGINT REFERENCES destinations(id) ON DELETE SET NULL,
    name VARCHAR(220) NOT NULL,
    category VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    address_text VARCHAR(350) NOT NULL,
    city VARCHAR(120) NOT NULL,
    latitude NUMERIC(9, 6),
    longitude NUMERIC(9, 6),
    verified_contact VARCHAR(200),
    accessibility_details VARCHAR(400),
    source_name VARCHAR(220),
    source_url VARCHAR(500),
    verification_status VARCHAR(40) NOT NULL DEFAULT 'SAMPLE_UNVERIFIED',
    last_verified_at TIMESTAMPTZ,
    publication_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    is_sponsored BOOLEAN NOT NULL DEFAULT FALSE,
    sponsorship_disclosure VARCHAR(300),
    content_language VARCHAR(10) NOT NULL DEFAULT 'en',
    is_sample_data BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_facilities_pub_cat ON facilities (publication_status, category) WHERE deleted_at IS NULL;
CREATE INDEX idx_facilities_destination ON facilities (destination_id);

CREATE TABLE announcements (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(250) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    publication_date TIMESTAMPTZ,
    expiration_date TIMESTAMPTZ,
    source_name VARCHAR(220) NOT NULL,
    source_url VARCHAR(500),
    verification_status VARCHAR(40) NOT NULL DEFAULT 'SAMPLE_UNVERIFIED',
    publication_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    content_language VARCHAR(10) NOT NULL DEFAULT 'en',
    is_sample_data BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_announcements_pub_date ON announcements (publication_status, publication_date DESC);

CREATE TABLE faqs (
    id BIGSERIAL PRIMARY KEY,
    question VARCHAR(350) NOT NULL,
    answer TEXT NOT NULL,
    category VARCHAR(60) NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    source_name VARCHAR(220),
    verification_status VARCHAR(40) NOT NULL DEFAULT 'ADMIN_REVIEWED',
    publication_status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    content_language VARCHAR(10) NOT NULL DEFAULT 'en',
    is_sample_data BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_faqs_pub_order ON faqs (publication_status, display_order ASC);

-- 3. Core Feature: Pilgrimage Group Coordination
CREATE TABLE pilgrimage_groups (
    id UUID PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    description TEXT,
    destination_id BIGINT REFERENCES destinations(id) ON DELETE SET NULL,
    destination_label VARCHAR(200) NOT NULL,
    arrival_date DATE NOT NULL,
    departure_date DATE NOT NULL,
    preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
    visibility VARCHAR(30) NOT NULL DEFAULT 'PRIVATE',
    join_approval_required BOOLEAN NOT NULL DEFAULT FALSE,
    organizer_contact_preference VARCHAR(255),
    travel_notes TEXT,
    max_members INTEGER NOT NULL DEFAULT 50 CHECK (max_members >= 2 AND max_members <= 500),
    share_slug VARCHAR(64) UNIQUE,
    share_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    moderation_status VARCHAR(30) NOT NULL DEFAULT 'NORMAL',
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_group_dates CHECK (departure_date >= arrival_date)
);

CREATE INDEX idx_groups_created_by ON pilgrimage_groups (created_by);
CREATE INDEX idx_groups_status ON pilgrimage_groups (status) WHERE deleted_at IS NULL;

CREATE TABLE group_memberships (
    id BIGSERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES pilgrimage_groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(30) NOT NULL,
    participation_status VARCHAR(30) NOT NULL DEFAULT 'JOINED',
    confirmation_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    accompanying_family_count INTEGER NOT NULL DEFAULT 0 CHECK (accompanying_family_count >= 0 AND accompanying_family_count <= 25),
    emergency_contact_shared BOOLEAN NOT NULL DEFAULT FALSE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (group_id, user_id)
);

CREATE INDEX idx_memberships_user ON group_memberships (user_id, participation_status);
CREATE INDEX idx_memberships_group ON group_memberships (group_id, participation_status);

CREATE TABLE group_invitations (
    id UUID PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES pilgrimage_groups(id) ON DELETE CASCADE,
    invite_code VARCHAR(32) NOT NULL UNIQUE,
    invite_token VARCHAR(96) NOT NULL UNIQUE,
    label VARCHAR(120),
    max_uses INTEGER,
    use_count INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invitations_group ON group_invitations (group_id);

CREATE TABLE join_requests (
    id BIGSERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES pilgrimage_groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    invitation_id UUID REFERENCES group_invitations(id) ON DELETE SET NULL,
    message VARCHAR(500),
    accompanying_family_count INTEGER NOT NULL DEFAULT 0 CHECK (accompanying_family_count >= 0 AND accompanying_family_count <= 25),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    review_note VARCHAR(500),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_join_requests_group_status ON join_requests (group_id, status);
CREATE INDEX idx_join_requests_user_status ON join_requests (user_id, status);

CREATE TABLE itinerary_items (
    id BIGSERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES pilgrimage_groups(id) ON DELETE CASCADE,
    activity_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    location_name VARCHAR(255) NOT NULL,
    destination_id BIGINT REFERENCES destinations(id) ON DELETE SET NULL,
    latitude NUMERIC(9, 6),
    longitude NUMERIC(9, 6),
    preparation_notes TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_itinerary_group_date ON itinerary_items (group_id, activity_date ASC, sort_order ASC, start_time ASC);

CREATE TABLE group_tasks (
    id BIGSERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES pilgrimage_groups(id) ON DELETE CASCADE,
    category VARCHAR(40) NOT NULL,
    title VARCHAR(220) NOT NULL,
    description VARCHAR(600),
    assigned_to_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    due_date DATE,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    completed_at TIMESTAMPTZ,
    is_sample_content BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_group_tasks_group ON group_tasks (group_id, completed);

CREATE TABLE meeting_points (
    id BIGSERIAL PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES pilgrimage_groups(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    address_text VARCHAR(350) NOT NULL,
    latitude NUMERIC(9, 6),
    longitude NUMERIC(9, 6),
    meeting_date DATE,
    meeting_time TIME,
    instructions TEXT,
    is_fallback_point BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_meeting_points_group ON meeting_points (group_id, meeting_date ASC);

-- 4. Personalized Planner & Personal Checklists
CREATE TABLE user_plans (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    destination_id BIGINT REFERENCES destinations(id) ON DELETE SET NULL,
    destination_name VARCHAR(200) NOT NULL,
    arrival_date DATE NOT NULL,
    departure_date DATE NOT NULL,
    travel_mode VARCHAR(30) NOT NULL,
    traveler_count INTEGER NOT NULL DEFAULT 1 CHECK (traveler_count >= 1 AND traveler_count <= 200),
    elderly_or_accessibility_needs BOOLEAN NOT NULL DEFAULT FALSE,
    traveling_with_children BOOLEAN NOT NULL DEFAULT FALSE,
    preferred_language VARCHAR(10) NOT NULL DEFAULT 'en',
    accommodation_plan VARCHAR(300),
    transport_plan VARCHAR(300),
    preferences_notes TEXT,
    generated_recommendations_json TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_plan_dates CHECK (departure_date >= arrival_date)
);

CREATE INDEX idx_user_plans_user ON user_plans (user_id, arrival_date ASC);

CREATE TABLE checklist_items (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id BIGINT REFERENCES user_plans(id) ON DELETE SET NULL,
    category VARCHAR(40) NOT NULL,
    title VARCHAR(220) NOT NULL,
    notes VARCHAR(500),
    due_date DATE,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    is_default_template BOOLEAN NOT NULL DEFAULT FALSE,
    is_sample_content BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_checklist_user ON checklist_items (user_id, completed, sort_order ASC);

-- 5. Notifications, Feedback, Moderation, Settings, Analytics & Audit Logs
CREATE TABLE notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(40) NOT NULL,
    title VARCHAR(220) NOT NULL,
    body VARCHAR(800) NOT NULL,
    action_url VARCHAR(300),
    read_at TIMESTAMPTZ,
    email_status VARCHAR(30) NOT NULL DEFAULT 'NOT_REQUESTED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_unread ON notifications (user_id, created_at DESC);

CREATE TABLE notification_preferences (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    in_app_group_updates BOOLEAN NOT NULL DEFAULT TRUE,
    in_app_itinerary_changes BOOLEAN NOT NULL DEFAULT TRUE,
    in_app_task_assignments BOOLEAN NOT NULL DEFAULT TRUE,
    email_important_updates BOOLEAN NOT NULL DEFAULT FALSE,
    email_join_events BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE feedback (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(120),
    email VARCHAR(200),
    category VARCHAR(40) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    page_path VARCHAR(255),
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    admin_notes TEXT,
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_feedback_status ON feedback (status, created_at DESC);

CREATE TABLE content_reports (
    id BIGSERIAL PRIMARY KEY,
    reporter_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    reporter_email VARCHAR(200),
    target_type VARCHAR(40) NOT NULL,
    target_id VARCHAR(64) NOT NULL,
    target_label VARCHAR(255),
    reason VARCHAR(50) NOT NULL,
    details TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    resolution_note TEXT,
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_content_reports_status ON content_reports (status, created_at DESC);

CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    actor_email VARCHAR(200),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(80) NOT NULL,
    entity_id VARCHAR(100),
    summary VARCHAR(500) NOT NULL,
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created ON audit_logs (created_at DESC);

CREATE TABLE application_settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value TEXT NOT NULL,
    category VARCHAR(60) NOT NULL,
    description VARCHAR(300),
    public_visible BOOLEAN NOT NULL DEFAULT FALSE,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE analytics_events (
    id BIGSERIAL PRIMARY KEY,
    event_type VARCHAR(80) NOT NULL,
    actor_role VARCHAR(40),
    metadata_category VARCHAR(80),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_analytics_events_type_created ON analytics_events (event_type, created_at DESC);

-- Baseline Roles & Non-Opinionated Application Configuration
INSERT INTO roles (name, description) VALUES
    ('ROLE_PILGRIM', 'Registered pilgrim able to create/join groups, maintain checklists, and save plans'),
    ('ROLE_ORGANIZER', 'Pilgrimage group organizer privilege marker'),
    ('ROLE_ADMIN', 'Platform administrator with moderation, content lifecycle, and configuration privileges');

INSERT INTO pilgrimage_events (slug, name, region, state, description, expected_year, active, is_sample_data) VALUES
    ('nashik-trimbakeshwar-2027',
     'Nashik–Trimbakeshwar Simhastha Kumbh Mela 2027',
     'Nashik & Trimbakeshwar (Godavari Basin)',
     'Maharashtra',
     'Primary pilgrimage region in Maharashtra encompassing the Panchavati / Ramkund Godavari ghats in Nashik city and the Trimbakeshwar Jyotirlinga temple town. Confirm all official dates and bathing schedules directly from official state administration notices before travel.',
     2027,
     TRUE,
     FALSE);

INSERT INTO application_settings (setting_key, setting_value, category, description, public_visible) VALUES
    ('platform.name', 'YatraSetu', 'GENERAL', 'Public platform display name', TRUE),
    ('platform.tagline', 'Your Journey, Connected.', 'GENERAL', 'Public platform tagline', TRUE),
    ('platform.primary_event_slug', 'nashik-trimbakeshwar-2027', 'EVENTS', 'Default pilgrimage region highlighted on home and explore pages', TRUE),
    ('platform.independence_notice', 'YatraSetu is an independent, free pilgrimage coordination companion and is not affiliated with or endorsed by any government authority or temple trust.', 'TRUST', 'Displayed across public advisories and footer', TRUE),
    ('groups.max_groups_per_user', '20', 'LIMITS', 'Maximum active pilgrimage groups a single account can create', FALSE),
    ('monetization.sponsored_listings_enabled', 'false', 'MONETIZATION', 'Future sponsored directory badge feature flag (disabled by default)', TRUE),
    ('monetization.affiliate_links_enabled', 'false', 'MONETIZATION', 'Future travel service affiliate disclosures flag (disabled by default)', TRUE);
