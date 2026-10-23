# YatraSetu — Production Deployment Guide

This guide covers deploying **YatraSetu** cleanly and securely in production with zero sample data, environment-based initial administrator bootstrap, persistent PostgreSQL storage, and HTTPS cookie hardening.

---

## 1. Pre-Deployment Checklist

1. **Generate strong secrets** (never commit `.env` to Git):
   ```bash
   cp .env.example .env
   openssl rand -base64 64   # Paste into JWT_SECRET
   openssl rand -base64 32   # Paste into POSTGRES_PASSWORD
   ```
2. **Confirm clean production mode** in `.env`:
   ```dotenv
   SPRING_PROFILES_ACTIVE=prod
   YATRASETU_SEED_SAMPLE_DATA=false
   AUTH_COOKIE_SECURE=true
   AUTH_COOKIE_SAMESITE=Lax
   SWAGGER_UI_ENABLED=false
   ```
3. **Configure one-time initial administrator bootstrap**:
   ```dotenv
   YATRASETU_ADMIN_EMAIL=ops@yourdomain.org
   YATRASETU_ADMIN_PASSWORD=<unique-strong-password-16+-chars>
   YATRASETU_ADMIN_NAME=Platform Administrator
   ```
   On first startup, `StartupBootstrapRunner` checks whether an account with `YATRASETU_ADMIN_EMAIL` exists. If absent, it creates the account with BCrypt-hashed credentials and `ROLE_ADMIN`. Once created:
   - Log in immediately and verify access to `/admin`.
   - Remove `YATRASETU_ADMIN_PASSWORD` from `.env` if desired — existing database accounts remain intact across restarts.

---

## 2. Launching the Container Stack

```bash
docker compose up --build -d
docker compose ps
```

Verify health checks:
```bash
curl -fsS http://127.0.0.1:${APP_HTTP_PORT:-8088}/actuator/health
# Expected: {"status":"UP"}

curl -fsS http://127.0.0.1:${APP_HTTP_PORT:-8088}/api/v1/meta/status
# Expected: {"environment":"production","smtpConfigured":...,"sampleDataSeeded":false,...}
```

---

## 3. Reverse Proxy & TLS Termination

Place an HTTPS reverse proxy (Caddy, Nginx, Traefik, or cloud load balancer) in front of the `frontend` container (`127.0.0.1:8088`):

### Example Caddyfile
```caddyfile
yatrasetu.yourdomain.org {
    encode zstd gzip
    reverse_proxy 127.0.0.1:8088
}
```
Ensure `X-Forwarded-Proto: https` is passed (Caddy does this automatically; `frontend/nginx.conf` forwards `Host`, `X-Real-IP`, `X-Forwarded-For`, and `X-Forwarded-Proto` to `backend:8080`).

---

## 4. Configuring Optional Outbound Email (SMTP)

YatraSetu degrades gracefully when SMTP is unconfigured (`YATRASETU_MAIL_ENABLED=false`), delivering all group updates via persistent in-app notifications. To enable transactional email delivery for account verification, password resets, and critical group updates:

```dotenv
YATRASETU_MAIL_ENABLED=true
SPRING_MAIL_HOST=smtp.yourprovider.org
SPRING_MAIL_PORT=587
SPRING_MAIL_USERNAME=postmaster@yourdomain.org
SPRING_MAIL_PASSWORD=<smtp-password>
YATRASETU_MAIL_FROM=no-reply@yourdomain.org
APP_PUBLIC_BASE_URL=https://yatrasetu.yourdomain.org
```
When `YATRASETU_MAIL_ENABLED=true`, Spring Boot Actuator also automatically activates mail server health checks on `/actuator/health`.

---

## 5. Populating Verified Production Directory Data

Because `prod` starts completely clean (`0` sample destinations, `0` sample advisories):
1. Sign in as `ROLE_ADMIN` and open **Admin Console** (`/admin`).
2. Add verified pilgrimage events under **Configuration** (`/admin/settings`).
3. Create verified destinations (`/admin/destinations`), facilities across the 13 categories (`/admin/facilities`), advisories (`/admin/announcements`), and FAQs (`/admin/faqs`), recording official source names, source URLs, and appropriate verification status (`PUBLIC_SOURCE_VERIFIED` or `ADMIN_REVIEWED`).
4. Finalize organization contact & jurisdiction details in `PrivacyPolicyPage` and `TermsPage` before opening registration to the public.

---

## 6. PostgreSQL Backup & Restore Runbook

### Daily Logical Backup
```bash
docker compose exec -T db pg_dump -U yatrasetu -Fc yatrasetu > backup_$(date +%Y%m%d_%H%M).dump
```

### Restore into Fresh Volume
```bash
docker compose exec -T db pg_restore -U yatrasetu -d yatrasetu --clean --if-exists < backup_YYYYMMDD_HHMM.dump
```
