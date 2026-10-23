# YatraSetu — Your Journey, Connected.

**YatraSetu** is a complete, free, mobile-first pilgrimage planning and private group coordination platform built for **Nashik–Trimbakeshwar Simhastha Kumbh Mela 2027** first and architected cleanly to support any Indian pilgrimage without rewriting core modules.

> **Independent Platform Disclaimer:** YatraSetu is an independent software platform and has **no affiliation with any central, state, municipal government authority, police department, railway board, or temple trust**. Core planning, group coordination, public directory access, and checklists are completely free. Always cross-check official bathing dates, crowd advisories, and traffic orders with official district/government channels.

---

## Key Capabilities

- **Public Information Without Login (14 Routes):** Searchable Nashik & Trimbakeshwar destination directory, 13-category facilities & services directory, published advisories, pilgrimage planning handbook, FAQs, privacy/terms, global search (`⌘K`/Search bar), and privacy-sanitized shareable group summaries.
- **Verification & Data Integrity Badges:** Every directory entry, facility, and announcement carries an explicit provenance status (`Public Source Verified`, `Admin Reviewed`, `User-Submitted (Unverified)`, or `Sample / Unverified`) plus source attribution and an inaccuracy reporting workflow.
- **Private Group Coordination:** Non-sequential invite codes/links (`YSxx-...`), optional manual organizer approval queue, participant RSVP & headcount tracking (without collecting sensitive PII about accompanying children), chronological itinerary creation/editing/reordering, primary & outer fallback meeting landmarks, shared tasks, and one-tap sanitized public summary sharing.
- **Personalized Pilgrimage Planner & Offline-Ready Checklist:** Deterministic preparation rule engine (works even as a guest preview without login; persists to PostgreSQL for registered users) paired with scoped read-only offline snapshot caching.
- **Multilingual UI (`en`, `hi`, `mr`):** Instant language switching across English, हिन्दी (Hindi), and मराठी (Marathi), updating `<html lang="...">` and persisting user preference across sessions.
- **Installable PWA:** Web App Manifest, custom geometric gateway-and-river icons (`192x192`, `512x512`, `svg`), offline connectivity indicator, `/offline.html` fallback, and a strict privacy-safe service worker (`public/sw.js`) that caches **only** public static/read-only routes and never caches authenticated or private group responses.
- **Full Administrator Console (10 Routes):** Live PostgreSQL metrics overview, user & role control, group moderation, full CRUD & publish/unpublish lifecycle for destinations, facilities, announcements, and FAQs, content report & user feedback queues, audit log viewer, and runtime configuration + multi-pilgrimage event management.

---

## Technology Stack

| Layer | Stack |
|---|---|
| **Frontend** | React 18, TypeScript 5, Vite 6, Tailwind CSS 3, React Router v6, TanStack Query v5, React Hook Form + Zod, Lucide Icons, Vitest + React Testing Library |
| **Backend** | Java 21, Spring Boot 3.4, Maven 3.9, Spring Security 6, Spring Data JPA / Hibernate 6, Flyway, Bean Validation, SpringDoc OpenAPI / Swagger UI |
| **Database** | PostgreSQL 17 (26 normalized tables, strict FK constraints, composite indexes) |
| **Packaging** | Multi-stage Dockerfiles (`backend/Dockerfile`, `frontend/Dockerfile` + `nginx.conf`) & `docker-compose.yml` |

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the complete architectural breakdown and **Mermaid Entity-Relationship (ER) diagram**.

---

## Repository Structure

```text
.
├── .env.example                 # Complete documented environment variable template
├── docker-compose.yml           # Production multi-container stack (PostgreSQL 17 + Spring Boot + Nginx PWA)
├── docs/
│   └── ARCHITECTURE.md          # Architectural decisions & 26-table Mermaid ER diagram
├── backend/                     # Java 21 / Spring Boot 3.4 REST API (/api/v1)
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/yatrasetu/
│       ├── main/resources/
│       │   ├── application.yml
│       │   ├── application-dev.yml
│       │   ├── application-prod.yml
│       │   └── db/migration/V1__init_schema.sql
│       └── test/java/com/yatrasetu/
├── frontend/                    # React 18 + TypeScript + Tailwind + PWA
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── public/                  # manifest.webmanifest, sw.js, offline.html, icons/
│   └── src/
│       ├── api/client.ts        # Auth/CSRF-aware API client + scoped offline checklist cache
│       ├── components/          # Reusable UI primitives & responsive AppShell
│       ├── context/             # AuthContext & ToastContext
│       ├── i18n/                # English, Hindi, Marathi translations & context
│       ├── lib/                 # OpenStreetMap provider abstraction & category labels
│       ├── pages/               # Public, Auth, Pilgrim, Group, Organizer, and Admin page suites
│       └── __tests__/           # Vitest + React Testing Library test suite
├── e2e/
│   └── run-fullstack-e2e.mjs    # Automated 12-flow full-stack + RBAC/privacy E2E suite
├── scripts/
│   └── generate-pwa-icons.py    # Deterministic SVG + 192px/512px PNG icon generator
├── DEPLOYMENT.md                # Production deployment, TLS, backup & bootstrap guide
└── TROUBLESHOOTING.md           # Diagnostics & operational runbook
```

---

## Local Development Quick Start

### Prerequisites
- **Java 21+** and **Maven 3.9+**
- **Node.js 20+** and **npm 10+**
- **PostgreSQL 15–17** running locally on port `5432`

### 1. Create Local Databases
```bash
sudo -u postgres psql -c "CREATE USER yatrasetu WITH PASSWORD 'yatrasetu_dev_password';"
sudo -u postgres psql -c "CREATE DATABASE yatrasetu OWNER yatrasetu;"
sudo -u postgres psql -c "CREATE DATABASE yatrasetu_test OWNER yatrasetu;"
```

### 2. Start Backend API (`dev` profile — port `8080`)
```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```
- API Base URL: `http://localhost:8080/api/v1`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`
- Swagger UI: `http://localhost:8080/swagger-ui/index.html`
- Health Check: `http://localhost:8080/actuator/health`

> **Note on Dev Sample Data:** In `dev` profile (`YATRASETU_SEED_SAMPLE_DATA=true`), clearly labeled sample destinations, facilities, advisories, FAQs, and 3 local test accounts (`pilgrim.dev@yatrasetu.local`, `organizer.dev@yatrasetu.local`, `admin.dev@yatrasetu.local`) are seeded automatically. In `prod` profile, `seed-sample-data` is strictly `false` — zero sample data or test users are created.

### 3. Start Frontend Dev Server (`port 5173`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` — Vite automatically proxies `/api`, `/v3/api-docs`, `/swagger-ui`, and `/actuator` to `http://127.0.0.1:8080`.

---

## Running with Docker Compose (Clean Production Mode)

```bash
cp .env.example .env
# Edit .env to set strong POSTGRES_PASSWORD, 64+ char JWT_SECRET, and optional initial admin bootstrap credentials:
# YATRASETU_ADMIN_EMAIL=admin@yourdomain.org
# YATRASETU_ADMIN_PASSWORD=<strong-unique-password>

docker compose up --build -d
```
- Application & PWA: `http://localhost:8088`
- Health check: `http://localhost:8088/actuator/health`

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for HTTPS reverse-proxy setup, cookie security flags, and database backup procedures.

---

## Automated Verification Suites

```bash
# 1. Backend Unit + PostgreSQL Integration Tests + Executable JAR Package
cd backend && mvn test package

# 2. Frontend Component/Flow Tests (Vitest + RTL) + TypeScript & Production Bundle Build
cd frontend && npm test && npm run build

# 3. Full-Stack 12-Flow End-to-End & Security Negative Verification (requires running dev servers)
node e2e/run-fullstack-e2e.mjs
```
