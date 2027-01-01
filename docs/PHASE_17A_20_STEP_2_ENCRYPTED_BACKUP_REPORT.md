# Phase 17A.20 — Step 2: Encrypted Mumbai Backup Execution Report

- **Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)
- **Branch / HEAD:** `supabase-mumbai-integration`
- **Target Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, `ap-south-1`)
- **Execution Status:** **`BLOCKED`** — Stopped safely before running `pg_dump`, creating directories, or exporting any data.
- **Data Export Confirmation:** **Zero `pg_dump` runs occurred, `C:\Users\Dhairya\mrj-backups` was not created, zero production records were read or exported, and zero secrets were printed or persisted.**

---

## 1. Pre-Execution Credential Verification

Checked `.env.local`, `.env`, and process environment variables (no secret values printed or logged):

| Requirement | Observed Status | Source Checked | Verdict |
| :--- | :--- | :--- | :--- |
| **Step 1 Report Review** | Read [`PHASE_17A_20_STEP_1_PRE_BACKUP_INSPECTION_REPORT.md`](file:///f:/maharaj-ji-ram-jyoti/docs/PHASE_17A_20_STEP_1_PRE_BACKUP_INSPECTION_REPORT.md) (`DIRECT_DB_TCP_5432=False`, IPv4 pooler `True`) | Local workspace | **PASS** |
| **IPv4 Session Pooler URI (`DB_DIRECT_URL` / Postgres URI)** | **`MISSING`** (neither in `.env.local`, `.env`, nor shell env) | `.env.local`, `.env`, process env | **BLOCKED** |
| **Backup Passphrase (`MRJ_BACKUP_PASSPHRASE`)** | **`MISSING`** (neither in `.env.local`, `.env`, nor shell env) | `.env.local`, `.env`, process env | **BLOCKED** |
| **Explicit User Confirmation of Export Plan** | **PENDING** (requires explicit confirmation after reviewing Section 2 below) | User prompt gate | **BLOCKED** |

---

## 2. Exact Pre-Export Plan (Awaiting User Review & Explicit Confirmation)

Before any `pg_dump` command executes, confirm the following exact parameters:

1. **Exact Connection & Target Scope:**
   - **Database Host:** IPv4 Supavisor Session Pooler in Mumbai (`aws-0-ap-south-1.pooler.supabase.com` or `aws-1-ap-south-1.pooler.supabase.com`, as shown under Supabase Dashboard → **Connect → Session pooler** — *not* IPv6-only `db.tbxnnhmkwtohcxlwhzza.supabase.co`, and *not* Seoul `yqxvprfutxmzjmixlqpm`)
   - **Port:** `5432` (Session Mode; SSL enforced, never `sslmode=disable`)
   - **Database User / Name:** `postgres.tbxnnhmkwtohcxlwhzza` / `postgres`
   - **Schema Scope:** `--schema=public` only (`pg_dump --format=custom --no-owner --no-acl`)
   - **Destination Directory & File Pattern:** `C:\Users\Dhairya\mrj-backups\ram_jyoti_mumbai_public_<UTC_TIMESTAMP>.dump.mrjbkup` (+ `.sha256` sidecar)
2. **Schema Limitation:** Export is strictly limited to `public` schema objects and data (`profiles`, `jaap_stats`, `jaap_events`, `daily_jaap_stats`, `mala_completions`, `guest_jaap_imports`, `sankalp_plans`, `sankalp_progress`, `ram_wall_submissions`).
3. **Production Data Sensitivity Warning:** The exported `public` dump contains **production application data** (including `profiles`, Jaap counts, timestamps, and any wall/sankalp submissions) and must be treated as confidential production data until securely deleted/archived.
4. **Git Exclusion:** `C:\Users\Dhairya\mrj-backups` is **outside** `F:\maharaj-ji-ram-jyoti` (`0` archives exist inside the repository) and cannot be tracked or committed by Git.
5. **Disk Space Verification:** Drive `C:\` currently has **`51.8 GB` free** for a **`12 MB`** database dump and transient verification artifact.
6. **Encryption Specification (`MRJBKUP1`):** Plaintext `.dump` is immediately encrypted via [`scripts/backup-archive.mjs`](file:///f:/maharaj-ji-ram-jyoti/scripts/backup-archive.mjs) / [`lib/backup-crypto.js`](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js) (`scrypt N=32768, r=8, p=1` + `HKDF-SHA256` -> `AES-256-GCM` with AAD + Encrypt-then-MAC `HMAC-SHA256` + detached `.sha256`), and any temporary plaintext dump files are verified byte-for-byte on round-trip decrypt and immediately deleted from disk.
7. **Managed Auth Exclusion:** **No** `auth.users`, `auth.identities`, encrypted password hashes, sessions, `on_auth_user_created_ram_jyoti` trigger definitions on `auth.users`, or managed Auth/SMTP Dashboard configuration are included in a `--schema=public` export.

---

## 3. Remediation Required to Unblock Step 2

- **Preferred (Zero Secret Persistence):** Run the encrypted backup directly in your local PowerShell session (never pasting your database password or `MRJ_BACKUP_PASSPHRASE` into chat), using the IPv4 **Session pooler** (`port 5432`, `sslmode=require`) from Supabase Dashboard → **Connect**, then share only the non-secret verification details (archive filename, byte size, `.sha256` match, and `pg_restore --list` confirmation).
- **Alternative (Agent-Executed After Explicit Approval):** If you explicitly authorize agent execution after reviewing Section 2 above, place the two variables temporarily in an untracked local `.env.backup.local` file (covered by `.gitignore` pattern `.env.*.local`), confirm execution of the exact Section 2 plan, and remove `.env.backup.local` immediately after Step 2 verification completes.
