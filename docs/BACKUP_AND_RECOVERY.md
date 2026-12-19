# Maharaj Ji Ram Jyoti — Backup & Disaster Recovery Readiness

## 1. Current Supabase Plan & Backup Status
- **Organization:** `Neem_Karoli_Baba` (`hrfdeevkmndzlmdwkhte`)
- **Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, region `ap-south-1`)
- **Plan:** Supabase **Free** (`tier_free`)
- **Automated Daily Backups:** **Not available** on the Supabase Free plan.
- **Point-in-Time Recovery (PITR):** **Not available** on the Supabase Free plan (requires Pro plan + PITR add-on).
- **Storage Buckets:** `0` storage buckets in use; static imagery resides in Git under `public/images/`.

---

## 2. Complete Backup & Recovery Coverage Audit

> [!WARNING]
> **`pg_dump --schema=public` is NOT a complete Supabase project backup.**
> All 9 `public` user tables (`profiles`, `jaap_stats`, `jaap_events`, `daily_jaap_stats`, `mala_completions`, `guest_jaap_imports`, `sankalp_plans`, `sankalp_progress`, `ram_wall_submissions`) reference `auth.users(id)` via foreign keys, and user bootstrap trigger `on_auth_user_created_ram_jyoti` lives on `auth.users` outside `schema=public`. Restoring `public` data into an empty project without matching `auth.users` fails foreign-key constraints unless Auth users are recovered via full platform backups (Supabase Pro/PITR) or controlled user re-provisioning. Do **not** restore managed `auth` schema tables directly via ad-hoc SQL.

| Recovery Category | Supported Backup Method | Supported Restore Method | Required Credentials | Free Plan Available? | Recovery Tested? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Public PostgreSQL schema & data** (`9` tables) | Supabase automated backup/PITR (Pro), or external `pg_dump --schema=public --format=custom` wrapped in **AES-256-GCM + independent HMAC-SHA256 (`MRJBKUP1`)** or `age` AEAD | Empty staging migrations `0001–20261218201500` + authenticated integrity/checksum verify + `pg_restore --data-only` (only when referenced `auth.users` IDs exist) or Pro physical restore | Direct Postgres URI (`DB_DIRECT_URL`) + separate KMS/vault backup passphrase | Manual `pg_dump` + AEAD only (**No** automated backups) | **Local isolated restore PASSED (`Phase 17B`)**; **Remote cloud staging UNTESTED** |
| **Supabase Auth users & identities** (`auth.users`, `auth.identities`, `app_metadata`) | Supabase automated physical backups / PITR (Pro); logical user inventory via Auth Admin API (`listUsers`, **excludes password hashes**) | Supabase Pro platform restore / PITR; Auth Admin API re-creation requires password reset emails | Supabase Org Admin (Pro) or server-side `SUPABASE_SERVICE_ROLE_KEY` | Platform snapshot: **No**; Auth Admin `listUsers`: Yes | **No (UNTESTED)** |
| **Auth provider & redirect configuration** (Email confirm, password length, URLs, OAuth) | Supabase Management API JSON export or Dashboard configuration audit snapshot | Supabase Management API update or Dashboard reconfiguration | Supabase Management Access Token / Org Admin | Yes (manual Dashboard / Management API export) | **No (UNTESTED)** |
| **Supabase Storage objects & metadata** (`storage.buckets`, `storage.objects`) | S3 / Storage API object mirror (if buckets exist) + Pro backup for `storage` metadata (`0` buckets currently used) | Recreate buckets/policies and re-upload objects to staging/new project | Server `SUPABASE_SERVICE_ROLE_KEY` / Storage S3 credentials | Not applicable (`0` buckets used) | **N/A (`0` buckets)** |
| **DB functions, triggers, policies & grants** (`13` RPCs, `11` RLS policies, `on_auth_user_created_ram_jyoti` on `auth.users`) | Version-controlled SQL migrations `supabase/migrations/0001–20261218201500` in Git (includes `auth.users` trigger) | Sequential migration execution (`supabase db push` / `0001–20261218201500`) on fresh database | Supabase CLI auth / Management token / Postgres admin | **Yes** (Git + Supabase migrations) | Local Docker drill **PASSED (`0001–20261218201500`)**; Mumbai applied `0001–0009` (**`20261218201500` pending**) |
| **Environment config & deployment settings** (`NEXT_PUBLIC_*`, hosting settings) | Offline encrypted vault copy of `.env.local` + hosting provider config export; `.env.example` template in Git | Populate environment variables in hosting dashboard + verify `/api/health` | Hosting Dashboard Admin + encrypted vault passphrase | **Yes** (manual encrypted vault) | **No (UNTESTED)** |

---

## 3. Safe Encrypted External `pg_dump` Strategy (Until Pro Plan Upgrade)

Because Free-plan projects lack automated backups and PITR, schedule logical **authenticated-encrypted** dumps of `schema=public` alongside version-controlled migrations and Auth configuration exports. **Do not rely on unauthenticated `AES-256-CBC` (`openssl enc -aes-256-cbc`) alone** — CBC without HMAC/AEAD fails to detect ciphertext or header tampering prior to decryption.

### Supported Authenticated Encryption Formats
1. **Built-in `MRJBKUP1` Envelope (`lib/backup-crypto.js`):** Uses `scrypt` (`N=16384, r=8, p=1`) + `HKDF-SHA256` to derive two cryptographically independent 256-bit keys (`encKey` for **AES-256-GCM** with AAD binding + `hmacKey` for Encrypt-then-MAC **HMAC-SHA256**), paired with a detached SHA-256 checksum verified before decryption.
2. **`age` AEAD (`age -p` / X25519 recipient key):** Modern ChaCha20-Poly1305 authenticated stream encryption + detached `sha256sum` manifest.

```bash
# 1. Export custom-format logical dump (supply DB_DIRECT_URL in ephemeral env only; never echo or commit).
pg_dump "$DB_DIRECT_URL" \
  --schema=public \
  --format=custom \
  --no-owner \
  --no-acl \
  --file="ram_jyoti_public_$(date -u +%Y%m%dT%H%M%SZ).dump"

# 2. Encrypt with authenticated encryption (MRJBKUP1 via lib/backup-crypto.js, or age AEAD) + SHA-256 checksum
age -p -o "ram_jyoti_public_$(date -u +%Y%m%dT%H%M%SZ).dump.age" "ram_jyoti_public_$(date -u +%Y%m%dT%H%M%SZ).dump"
sha256sum "ram_jyoti_public_$(date -u +%Y%m%dT%H%M%SZ).dump.age" > "ram_jyoti_public_$(date -u +%Y%m%dT%H%M%SZ).dump.age.sha256"
rm -f "ram_jyoti_public_$(date -u +%Y%m%dT%H%M%SZ).dump"
```

### Secret & Key-Management Rules
- Never place database passwords, `SUPABASE_SERVICE_ROLE_KEY`, or `DB_DIRECT_URL` inside `.env.example`, Git commits, browser bundles, or plaintext backups.
- **Never store encryption passphrases or private keys alongside backup files** in the same bucket, folder, or host; keep passphrases in a separate password manager or cloud KMS (`>= 24`-character random secret).
- Rotate backup passphrases periodically and store staging vs. production passphrases separately.
- Always verify the SHA-256 checksum AND authenticated MAC/GCM tag before attempting `pg_restore`.
- Restrict CI backup runner credentials to least-privilege environment secrets.

### Retention Policy Recommendations
- **Daily dumps:** Retain **7** days.
- **Weekly Sunday dumps:** Retain **4** weeks.
- **Monthly milestone / pre-migration dumps:** Retain **6–12** months.
- Always take a verified pre-migration encrypted dump immediately before executing any SQL migration in production.

---

## 4. Restore Procedure & Non-Production Verification Plan

1. **Provision Isolated Sandbox Target:** Restore ONLY into a fresh staging/branch Supabase project or ephemeral local Postgres container (`supabase start`), **never** directly over production.
2. **Apply Versioned Schema First:** Run checked-in migrations (`supabase/migrations/0001` through `20261218201500`) sequentially in an empty target database to recreate `public` tables, RLS policies, `on_auth_user_created_ram_jyoti` on `auth.users`, and hardened `SECURITY DEFINER` RPCs.
3. **Prepare Auth Users & Config (If Logical Restore):** Reapply Auth settings via Management API/Dashboard; for non-Pro logical tests, only restore `public` data after matching test Auth user UUIDs exist in staging `auth.users` (note `handle_new_ram_jyoti_user()` expects `auth.users.raw_user_meta_data` when triggers fire; never overwrite live production `auth` tables with raw SQL).
4. **Verify Integrity, Decrypt & Restore Public Data:**
   ```bash
   sha256sum -c ram_jyoti_public_YYYYMMDDTHHMMSSZ.dump.age.sha256
   age -d -o restore_verify.dump ram_jyoti_public_YYYYMMDDTHHMMSSZ.dump.age
   pg_restore --data-only --schema=public --exit-on-error --dbname="$STAGING_DB_URL" restore_verify.dump
   rm -f restore_verify.dump
   ```
5. **Non-Production Verification Checklist:**
   - Verify row counts on `profiles`, `jaap_stats`, `jaap_events`, `daily_jaap_stats`, `mala_completions`, `guest_jaap_imports`, `sankalp_plans`, `sankalp_progress`, and `ram_wall_submissions`.
   - Confirm `pg_class.relrowsecurity = true` on all `9` tables and `on_auth_user_created_ram_jyoti` exists on `auth.users`.
   - Verify `/api/health` reports `schemaReady: true` against staging before switching DNS or promoting.

---

## 5. Environment & Git Recovery
- **Source & Migrations:** Stored on verified GitHub origin (`dhairya1993/maharaj-ji-ram-jyoti`, branch `supabase-mumbai-integration`), tagged on each approved release.
- **Environment Secrets Recovery:** Maintain an offline encrypted record of `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, and Auth OAuth/SMTP provider settings.
