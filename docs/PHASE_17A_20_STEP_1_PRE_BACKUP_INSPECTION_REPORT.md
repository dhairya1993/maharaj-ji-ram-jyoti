# Phase 17A.20 — Step 1: Mumbai Supabase Pre-Backup Inspection Report

- **Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)
- **Branch / HEAD:** `supabase-mumbai-integration`
- **Inspection Mode:** Strictly Read-Only Pre-Backup Inspection (Step 1 only)
- **Data Export Confirmation:** **No production database data was exported, downloaded, materialized, or read from application/user tables, and no backup archive or backup directory was created.**
- **Classifications Used:** `PASS`, `FAIL`, `BLOCKED`, `NOT TESTED`

---

## Executive Pre-Backup Verdict

| Inspection Item | Classification | Observed Status Summary |
| :--- | :--- | :--- |
| **1. Project Ref & Region Verification** | **PASS** | Project ref `tbxnnhmkwtohcxlwhzza` (`maharaj-ji-ram-jyoti-mumbai`), region `ap-south-1`, status `ACTIVE_HEALTHY`, PostgreSQL `17.12.0.002` (`12 MB` DB). |
| **2. Database Connection Config (No Secrets)** | **BLOCKED (Locally Missing DB URI)** | `.env.local` targets `https://tbxnnhmkwtohcxlwhzza.supabase.co`, but Postgres URI variables (`DB_DIRECT_URL`, `DATABASE_URL`, `DIRECT_URL`, `POSTGRES_URL*`) are **MISSING** locally. |
| **3. Tool Versions (`pg_dump`, `pg_restore`, `psql`, `supabase`)** | **PASS** | Exact server/client parity: `pg_dump 17.12`, `pg_restore 17.12`, `psql 17.12`, `supabase 3.7.0`. |
| **4. Backup Tooling Review** | **PASS** | `scripts/backup-archive.mjs`, `lib/backup-crypto.js`, and `docs/BACKUP_AND_RECOVERY.md` verified intact. *(Reminder: `--schema=public` excludes `auth` schema and Auth Dashboard settings.)* |
| **5. Encryption Key Status (`MRJ_BACKUP_PASSPHRASE`)** | **MISSING** (`BLOCKED` for Step 2) | `MRJ_BACKUP_PASSPHRASE` is **MISSING** (neither in process environment nor `.env.local`). |
| **6. Backup Destination Readiness** | **PASS (with note)** | Intended destination `C:\Users\Dhairya\mrj-backups` does not exist yet (`DEST_EXISTS=False`, not created here), resides **outside** the Git repository, `C:` has `52.17 GB` free (`F:` `213.57 GB` free), and `0` archives exist inside the repo. |
| **7. Non-Mutating Connectivity Check** | **FAIL (Direct IPv6) / PASS (IPv4 Session Pooler & API)** | `db.tbxnnhmkwtohcxlwhzza.supabase.co` resolves to **IPv6 (`AAAA`) only** and TCP `5432` returns **`False`** from this host (`DIRECT_DB_TCP_5432=False`). IPv4 Supavisor poolers (`aws-0`/`aws-1-ap-south-1.pooler.supabase.com:5432`) return **`True`**, and `supabase_mcp` non-data probe confirmed `postgres`, `PostgreSQL 17.12`, `12 MB`, `UTC`. |
| **Step 2 Backup Execution Readiness** | **BLOCKED** | Ready to proceed **only after** supplying ephemeral Session-Pooler `DB_DIRECT_URL` (IPv4 `ap-south-1` port `5432`) + `MRJ_BACKUP_PASSPHRASE` (`>= 12` enforced / `>= 24` recommended chars), creating `C:\Users\Dhairya\mrj-backups`, and receiving explicit owner approval. |

---

## 1. Project & Region Verification — `PASS`

Verified via `supabase_mcp:get_project` (read-only metadata):
- **Project Ref / ID:** `tbxnnhmkwtohcxlwhzza` (exact match)
- **Project Name:** `maharaj-ji-ram-jyoti-mumbai`
- **Organization ID:** `hrfdeevkmndzlmdwkhte` (`Neem_Karoli_Baba`, `tier_free`)
- **Region:** `ap-south-1` (Mumbai)
- **Status:** `ACTIVE_HEALTHY`
- **Database Host / Version:** `db.tbxnnhmkwtohcxlwhzza.supabase.co`, PostgreSQL `17.12.0.002` (`postgres_engine: "17"`, `release_channel: "ga"`)
- **Created At:** `2026-12-12T13:36:14.357296Z`
- **Database Size (System Catalog Only):** `12 MB` (`postgres`, `UTC`)

---

## 2. Database Connection Configuration (Without Secret Exposure)

Checked local environment files (`.env.example`, `.env.local`) and current Windows process environment variables without printing any values:

| Configuration Item | Presence / Target Match | Source | Classification |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Present & matches `^https://tbxnnhmkwtohcxlwhzza\.supabase\.co/?$` (`True`) | `.env.local` | **PASS** |
| `DB_DIRECT_URL` | **MISSING** | `NONE` | **BLOCKED** |
| `DATABASE_URL` | **MISSING** | `NONE` | **BLOCKED** |
| `DIRECT_URL` | **MISSING** | `NONE` | **BLOCKED** |
| `SUPABASE_DB_URL` | **MISSING** | `NONE` | **BLOCKED** |
| `POSTGRES_URL` | **MISSING** | `NONE` | **BLOCKED** |
| `POSTGRES_URL_NON_POOLING` | **MISSING** | `NONE` | **BLOCKED** |

*(Note: Postgres credentials exist only in Vercel Production secrets / Supabase Dashboard and are intentionally absent from local `.env.local`.)*

---

## 3. Tool Versions — `PASS`

Verified via local CLI commands:
- **`pg_dump`:** `pg_dump (PostgreSQL) 17.12` (matches remote `PostgreSQL 17.12`)
- **`pg_restore`:** `pg_restore (PostgreSQL) 17.12`
- **`psql`:** `psql (PostgreSQL) 17.12`
- **Supabase CLI:** `3.7.0` (`supabase --version`)

---

## 4. Backup Tooling Verification — `PASS`

Inspected [scripts/backup-archive.mjs](file:///f:/maharaj-ji-ram-jyoti/scripts/backup-archive.mjs), [lib/backup-crypto.js](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js), and [docs/BACKUP_AND_RECOVERY.md](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md):
- **CLI Wrapper ([scripts/backup-archive.mjs](file:///f:/maharaj-ji-ram-jyoti/scripts/backup-archive.mjs)):** `encrypt` / `decrypt` subcommands read passphrase exclusively from `process.env.MRJ_BACKUP_PASSPHRASE` (never CLI args), emit `<outputPath>.sha256` sidecar digests, and validate `MRJ_BACKUP_SHA256` or `<inputPath>.sha256` on decryption.
- **Cryptography ([lib/backup-crypto.js](file:///f:/maharaj-ji-ram-jyoti/lib/backup-crypto.js)):** `MRJBKUP1` envelope (`8B`) + `scrypt (N=32768, r=8, p=1)` + `HKDF-SHA256` separate `encKey` (`AES-256-GCM`, AAD-bound header/salt/IV) and `hmacKey` (Encrypt-then-MAC `HMAC-SHA256`), `64 MiB` max payload guard, and buffer zeroization (`fill(0)`).
- **Backup Scope Reminder ([docs/BACKUP_AND_RECOVERY.md](file:///f:/maharaj-ji-ram-jyoti/docs/BACKUP_AND_RECOVERY.md)):** `--schema=public` covers `public` tables/data/RPCs/policies only; it **excludes** `auth.users`, `auth.identities`, `on_auth_user_created_ram_jyoti` trigger on `auth.users`, `supabase_migrations`, and Auth Dashboard/SMTP settings.

---

## 5. Encryption Key Configuration Status

- **`MRJ_BACKUP_PASSPHRASE`:** **`MISSING`** (checked both Windows process environment and `.env.local`; format rules in `lib/backup-crypto.js` require string length `>= 12` chars and `<= 1024` UTF-8 bytes, with `docs/BACKUP_AND_RECOVERY.md` recommending `>= 24` random chars supplied transiently in memory only).
- **`MRJ_BACKUP_SHA256`:** **`MISSING`** (only needed at decrypt time if not reading the `.sha256` sidecar file automatically).

---

## 6. Backup Destination Readiness — `PASS` (Not Yet Created)

Inspected without creating any directories or files and without opening or altering any archives:
- **Intended Destination Path:** `C:\Users\Dhairya\mrj-backups`
- **Exists Currently:** `False` (no pre-existing backup archives in `C:\Users\Dhairya\mrj-backups`)
- **Existing Archives Inside Repository (`*.dump`, `*.mrjbkup`, `*.age`, `*.bak`, `*.sql.gz`):** `0` files found (`REPO_ARCHIVE_COUNT=0`).
- **Disk Space:**
  - `C:\` drive: **`52.17 GB` free** (`179.65 GB` used) — ample headroom for a `12 MB` database dump + temporary decrypt verification file.
  - `F:\` drive (workspace): **`213.57 GB` free** (`252.19 GB` used).
- **Git Exclusion Verification:**
  - `C:\Users\Dhairya\mrj-backups` is located **outside** the `F:\maharaj-ji-ram-jyoti` Git working tree, so archives stored there cannot be accidentally committed.
  - **Repository `.gitignore` gap noted:** [`.gitignore`](file:///f:/maharaj-ji-ram-jyoti/.gitignore) currently ignores `.env*`, `.vercel`, `supabase/.temp/`, etc., but does **not** ignore `*.dump`, `*.mrjbkup`, `*.age`, or `*.sha256`. Never place backup dumps inside `F:\maharaj-ji-ram-jyoti`.

---

## 7. Non-Mutating Connection Verification

Performed DNS, TCP port, and zero-user-data system catalog checks:

| Check | Target / Endpoint | Result | Verdict |
| :--- | :--- | :--- | :--- |
| **DNS Resolution (Direct DB)** | `db.tbxnnhmkwtohcxlwhzza.supabase.co` | Resolves **only** to `AAAA` (`IPv6`: `2406:da1a:109c:2600:8d99:3324:1b50:a598`), **no IPv4 `A` record** | **FAIL (IPv6-only direct host)** |
| **TCP Port 5432 (Direct DB)** | `db.tbxnnhmkwtohcxlwhzza.supabase.co:5432` | `TcpTestSucceeded = False` from this Windows network | **FAIL** (`pg_dump` to `db.` will fail on this host) |
| **TCP Port 5432 (IPv4 Poolers)** | `aws-0-ap-south-1.pooler.supabase.com:5432` (`65.0.195.55`) & `aws-1-ap-south-1.pooler.supabase.com:5432` (`3.109.171.244`) | `TcpTestSucceeded = True` on both IPv4 endpoints | **PASS** (Use Supabase Dashboard **Session Pooler** URI on port `5432`) |
| **Control-Plane / System DB Check** | `supabase_mcp:execute_sql` (`current_database()`, `version()`, `pg_database_size`, `TimeZone`) | `db_name="postgres"`, `PostgreSQL 17.12 on aarch64-unknown-linux-gnu`, `12 MB`, `UTC` | **PASS** (zero application/user rows read) |
| **Direct Client `pg_dump`/`psql` Auth Test** | N/A | **NOT TESTED** (`DB_DIRECT_URL` absent; direct SQL export prohibited in Step 1) | **NOT TESTED** |

---

## 8. Exact Blockers & Remediation Steps Before Step 2 (Backup Execution)

| Blocker | Why It Blocks Step 2 | Exact Remediation Step |
| :--- | :--- | :--- |
| **PRE-01: Direct DB Host `db.tbxnnhmkwtohcxlwhzza.supabase.co:5432` is IPv6-only & unreachable from this Windows host** | `pg_dump` targeting `db.tbxnnhmkwtohcxlwhzza.supabase.co:5432` will fail TCP connection (`DIRECT_DB_TCP_5432=False`). | Obtain the **IPv4-compatible Supavisor Session Pooler** Postgres URI (`port 5432`, user `postgres.tbxnnhmkwtohcxlwhzza`, host `aws-*-ap-south-1.pooler.supabase.com`, `sslmode=require`) from Supabase Dashboard → **Connect** (do **not** use Transaction Pooler port `6543` for `pg_dump`, and do **not** save it into `.gitignore`-risky tracked files). |
| **PRE-02: Postgres Connection URI (`DB_DIRECT_URL`) is `MISSING` locally** | `pg_dump` cannot connect without an ephemeral Session Pooler URI. | Supply `$env:DB_DIRECT_URL` transiently in the authorized Step 2 PowerShell session only, clearing it immediately after completion. |
| **PRE-03: Encryption Passphrase (`MRJ_BACKUP_PASSPHRASE`) is `MISSING`** | `scripts/backup-archive.mjs` aborts without `MRJ_BACKUP_PASSPHRASE` (`>= 12` chars required; `>= 24` chars recommended). | Supply `$env:MRJ_BACKUP_PASSPHRASE` transiently in Step 2 from a separate password manager/vault, never stored alongside `C:\Users\Dhairya\mrj-backups`. |
| **PRE-04: Destination folder `C:\Users\Dhairya\mrj-backups` not yet created** | `pg_dump` output path parent directory must exist before writing. | Create `C:\Users\Dhairya\mrj-backups` only when authorized to run Step 2. |

---

## Explicit Step 1 Stop & Confirmation

- **Confirmed:** Zero `pg_dump` commands were executed, zero production data rows were exported or viewed, zero backup archives or folders were created, and zero Supabase/Auth/Vercel/Git modifications were performed.
- **Next Gate:** Wait for explicit user approval (and ephemeral Session-Pooler URI + passphrase readiness) before proceeding to **Step 2: Encrypted Pre-Migration Backup Execution**.
