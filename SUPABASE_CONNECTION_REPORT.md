# Supabase Connection Report — Maharaj Ji Ram Jyoti (`v1.0.0-rc.1`)

**Date:** 2026-12-11  
**Target Organization:** `Neem_Karoli_Baba`  
**Target Project:** `maharaj-ji-ram-jyoti`  
**Target Region:** Mumbai (`ap-south-1`)  
**Status:** **NOT CONNECTED YET (`.env.local` absent; migrations `0001`–`0005` not applied)**

---

## 1. Environment Variable Presence & Security Check

| Item | Status | Notes |
|---|---|---|
| `.env.local` file | **Absent** | Not created yet in `F:\maharaj-ji-ram-jyoti` |
| `.env` file | **Absent** | — |
| `NEXT_PUBLIC_SUPABASE_URL` | **Not Set** | Required (Mumbai project URL `https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Not Set** | Required (Mumbai public anon/publishable key) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Not Set** | Not used by browser code; must never be in `NEXT_PUBLIC_*` |
| `.gitignore` protection | **Verified** | Excludes `.env` and `.env.local` |
| Secret scan in runtime code | **PASS** | Zero `service_role` keys or database passwords in `app/`, `components/`, `lib/`, `public/` |

---

## 2. Safe Connectivity & Health Check (`/api/health`)

Implemented [supabase-health.js](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-health.js) and updated [route.ts](file:///f:/maharaj-ji-ram-jyoti/app/api/health/route.ts) (`GET /api/health`) to report safe status without exposing URLs, keys, user data, or stack traces:

- **Observed Result (Current Unconfigured State):**
  ```json
  {
    "configured": false,
    "reachable": false,
    "authAvailable": false,
    "schemaReady": false,
    "schemaStatus": "not_configured"
  }
  ```
- **Health State Distinctions Verified by Unit Tests ([supabase-health.test.mjs](file:///f:/maharaj-ji-ram-jyoti/tests/supabase-health.test.mjs)):**
  - `application`: `'healthy'` (Next.js `/api/health` responds `200` with `Cache-Control: no-store`)
  - `not_configured`: Env vars absent
  - `invalid_config`: Malformed URL or missing anon key
  - `unreachable`: Network/timeout failure reaching Supabase
  - `auth_failed`: Supabase reachable, but `401`/`403` from `/auth/v1/settings` or public RPCs
  - `migration_pending`: Supabase & Auth reachable, but required tables/RPCs (`jaap_stats`, `sankalp_plans`, `get_global_jaap_totals`, `get_approved_ram_wall`, `get_pending_ram_wall_entries`) return `404`
  - `ready`: Auth healthy and all migrations `0001`–`0005` objects exist

---

## 3. Client Integration Review

- [supabase-browser.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-browser.ts): Official `@supabase/supabase-js` singleton client with PKCE, `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: true`, typed `Database` schema matching `0001`–`0005`, and URL origin validation before calling `createClient()`.
- [supabase-public.ts](file:///f:/maharaj-ji-ram-jyoti/lib/supabase-public.ts): Public anon-key `fetch` to `get_global_jaap_totals` with URL validation and 5-second `AbortController` timeout.

---

## 4. Migration Execution Plan (Pending Approval & `.env.local`)

Migrations have **not** been applied to the Mumbai project or the old Seoul project. Once `.env.local` is configured and you explicitly approve execution, apply in exact order:

1. `supabase/migrations/0001_jaap_foundation.sql`
2. `supabase/migrations/0002_global_community_and_guest_import.sql`
3. `supabase/migrations/0003_authenticated_jaap_controls.sql`
4. `supabase/migrations/0004_sankalp_wall_privacy.sql`
5. `supabase/migrations/0005_offline_queue_admin_security.sql`

---

## 5. Exact Next Steps to Connect Mumbai Supabase

1. Create `F:\maharaj-ji-ram-jyoti\.env.local` from `.env.example` with the Mumbai (`ap-south-1`) `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. In Supabase (**Authentication → URL Configuration**), set Site URL to `http://localhost:3000` and Redirect URLs to `http://localhost:3000/**`.
3. Approve and run migrations `0001`–`0005` in order in the Mumbai Supabase SQL Editor.
4. Start the local app (`npm run dev`), check `GET /api/health` confirms `schemaStatus: "ready"`, and complete live auth, RLS, offline sync, and admin moderation tests.
