# Phase 17A.20 — Step 2A: Secure Credentials Setup & Connection Preflight Report

- **Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)
- **Branch:** `supabase-mumbai-integration`
- **Target Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, `ap-south-1`)
- **Re-Run Mode:** Process-inherited environment check only (no fallback to `.env` / `.env.local`, no `pg_dump`, no `pg_restore`, no archive/directory creation, no secrets printed or stored).

---

## Re-Run Preflight Status Summary

| Check | Status | Observed Evidence |
| :--- | :--- | :--- |
| **Credentials present (`DB_DIRECT_URL` & `MRJ_BACKUP_PASSPHRASE`)** | **MISSING** | `DB_DIRECT_URL_PRESENT=False`, `MRJ_BACKUP_PASSPHRASE_PRESENT=False` in process env; `USER_DB_PRESENT=False`, `USER_PASS_PRESENT=False` in Windows User env. |
| **Project/host verification** | **FAIL** | Blocked by missing `DB_DIRECT_URL`. Required: Mumbai Session Pooler (`aws-*-ap-south-1.pooler.supabase.com`), port `5432`, database `postgres`, username `postgres.tbxnnhmkwtohcxlwhzza`. |
| **SSL verification (`verify-full`)** | **FAIL** | Blocked by missing `DB_DIRECT_URL`. Must enforce `sslmode=verify-full&sslrootcert=<path-to-prod-ca-2021.crt>`. |
| **PostgreSQL authentication (`SELECT current_database(), version(), now();`)** | **NOT TESTED** | Blocked (`STOP=MISSING_CREDENTIALS`). |
| **No data export performed** | **CONFIRMED** | Zero `pg_dump` or `pg_restore` calls and zero queries against application tables. |
| **No archive created** | **CONFIRMED** | `C:\Users\Dhairya\mrj-backups` not created and zero archives created. |

---

## Root Cause Found During Re-Run (`language_server` Not Cold-Restarted)

Inspection via `Get-Process -Name "*antigravity*","*language_server*"` revealed:
- `language_server` (`PID 11352`) and the active `Antigravity` background processes have **`StartTime = 20-12-2026 20:00:10`** (almost 4 hours prior to the 23:55 relaunch attempt).
- Because Electron (`Antigravity.exe`) / `language_server` remained running in the background when the window was closed, launching `Antigravity.exe` attached the workspace to the existing **20:00:10** process tree instead of spawning a fresh parent process inheriting the PowerShell `$env:` variables.

---

## How to Resolve Cleanly (Choose Option A or Option B)

### Option A — True Cold Restart of Antigravity & `language_server` (If You Want Antigravity to Run Step 2A/2)
1. **Save any open edits**, then close Antigravity and end any lingering background `Antigravity` / `language_server` processes (via Task Manager or the command below).
2. In your configured PowerShell window (never paste secrets in chat):
   ```powershell
   # Ensure no 20:00 background instance remains to intercept the relaunch
   Get-Process -Name "Antigravity","language_server" -ErrorAction SilentlyContinue | Stop-Process -Force

   # Set ephemeral variables in this PowerShell process only
   $env:DB_DIRECT_URL = "postgresql://postgres.tbxnnhmkwtohcxlwhzza:<URL_ENCODED_PASSWORD>@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=verify-full&sslrootcert=C:/Users/Dhairya/mrj-certs/prod-ca-2021.crt"
   $env:MRJ_BACKUP_PASSPHRASE = "<YOUR_24_PLUS_CHAR_PASSPHRASE>"

   # Confirm non-empty in this shell before launching
   Write-Output "DB_SET=$(-not [string]::IsNullOrEmpty($env:DB_DIRECT_URL)) PASS_SET=$(-not [string]::IsNullOrEmpty($env:MRJ_BACKUP_PASSPHRASE))"

   # Cold-launch Antigravity cleanly
   & "C:\Users\Dhairya\AppData\Local\Programs\antigravity\Antigravity.exe" "F:\maharaj-ji-ram-jyoti"
   ```
   *(Replace `aws-0-ap-south-1...` with the exact host from Dashboard → Connect → Session pooler, and adjust `sslrootcert` path to your downloaded `prod-ca-2021.crt`.)*

### Option B — Execute Non-Mutating `psql` Check Directly in Your Configured PowerShell Terminal (No Restart Needed)
If you prefer not to terminate the active Antigravity session, run **only** the Step 2A system connectivity check directly in your already-configured PowerShell window (keeping secrets out of chat):

```powershell
psql "$env:DB_DIRECT_URL" -v ON_ERROR_STOP=1 -Atc "SELECT current_database(), version(), now();"
```

Share only the returned non-secret line (database name, Postgres version, timestamp) and confirm both variables are valid locally before authorizing Step 2 (`pg_dump`).

---

## Explicit Step 2A Stop

Stopping at **Step 2A (`MISSING` / `NOT TESTED`)**. Zero exports, zero `pg_dump`/`pg_restore` calls, zero directory/archive creations, and zero remote mutations were executed.
