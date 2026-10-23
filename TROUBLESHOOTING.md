# YatraSetu — Troubleshooting & Operations Guide

---

## 1. `/actuator/health` Returns `503 DOWN`
- **Symptom:** Container health check fails or `/actuator/health` reports `mail: DOWN`.
- **Cause:** `YATRASETU_MAIL_ENABLED=true` was set without valid `SPRING_MAIL_HOST` / credentials, or PostgreSQL is unreachable.
- **Fix:**
  - If running without an external SMTP server, set `YATRASETU_MAIL_ENABLED=false` (default).
  - Verify PostgreSQL connectivity: `pg_isready -h 127.0.0.1 -p 5432 -U yatrasetu`.

---

## 2. `403 Forbidden` (`CSRF_INVALID`) on State-Changing Requests (`POST`/`PUT`/`PATCH`/`DELETE`)
- **Cause:** When authenticating solely via `HttpOnly` cookie (`ys_access_token`) without an `Authorization: Bearer` header, `JwtAuthenticationFilter` enforces double-submit CSRF protection requiring the `X-XSRF-TOKEN` request header to match the `XSRF-TOKEN` cookie.
- **Fix:**
  - Use the built-in `apiRequest()` client (`frontend/src/api/client.ts`), which attaches both `Authorization: Bearer <token>` and `X-XSRF-TOKEN` automatically.
  - If testing manually via `curl` with cookies (`-b cookies.txt`), pass `-H "X-XSRF-TOKEN: <cookie-value>"` or pass `-H "Authorization: Bearer <accessToken>"`.

---

## 3. `401 Unauthorized` Over Plain HTTP (`http://localhost:8088`) in Docker Compose
- **Cause:** `AUTH_COOKIE_SECURE=true` prevents browsers from transmitting `Secure` cookies over non-HTTPS `http://` connections unless running on `localhost` or behind TLS.
- **Fix:**
  - In production, serve traffic over HTTPS via reverse proxy and keep `AUTH_COOKIE_SECURE=true`.
  - Only when testing Docker Compose on a plain HTTP LAN IP without TLS, temporarily set `AUTH_COOKIE_SECURE=false` in `.env`.

---

## 4. `429 Too Many Requests` During Login or Invite Testing
- **Cause:** `SlidingWindowRateLimiter` protects authentication (`/api/v1/auth/*`) and group join (`/api/v1/groups/join`) endpoints against brute-force guessing (`15/min` auth and `10/min` invites in `prod`; `60/min` and `30/min` in `dev`).
- **Fix:** Wait 60 seconds for the sliding window to expire, or tune `AUTH_RATE_LIMIT_PER_MINUTE` / `INVITE_RATE_LIMIT_PER_MINUTE` if running automated load tests in staging.

---

## 5. Stale Frontend Bundle or Service Worker Cache
- **Cause:** An older PWA service worker (`sw.js`) cached static shell assets from a prior build.
- **Fix:**
  - `frontend/nginx.conf` serves `/sw.js` with `Cache-Control: no-cache, no-store, must-revalidate` so browsers pick up updated service workers automatically on reload.
  - During local debugging, open Chrome/Firefox DevTools → **Application → Service Workers → Unregister** and **Clear site data**.

---

## 6. Password Reset / Verification Emails Not Arriving Locally
- **Cause:** Local development runs with `YATRASETU_MAIL_ENABLED=false` so no real emails are sent accidentally.
- **Fix:** Check backend logs for `[DEV-EMAIL-MODE]` entries, or in non-production profiles use the **Development Reset / Verification Link** displayed directly on `/forgot-password` and `/settings/security`.
