# Phase 17A.20 — Step 2B: Guided Supabase Session Pooler Setup Report

- **Project:** Maharaj Ji Ram Jyoti (`F:\maharaj-ji-ram-jyoti`)
- **Branch:** `supabase-mumbai-integration`
- **Target Supabase Project:** `maharaj-ji-ram-jyoti-mumbai` (`tbxnnhmkwtohcxlwhzza`, `ap-south-1`, PostgreSQL `17.12`)
- **Safety Scope:** Zero `pg_dump`, zero `pg_restore`, zero production data export, zero archive/directory creation, zero password resets or project/Auth/Vercel/Git modifications, zero secrets written or exposed.

---

## Verification Summary

| Check | Status | Observed Evidence |
| :--- | :--- | :--- |
| **Built-In Browser Dashboard Inspection** | **BLOCKED (Sign-In Required)** | Built-in browser navigated to `https://supabase.com/dashboard/project/tbxnnhmkwtohcxlwhzza` and was redirected to `https://supabase.com/dashboard/sign-in?returnTo=%2Fproject%2Ftbxnnhmkwtohcxlwhzza` (`"Sign in \| Supabase Dashboard"`). Paused immediately without entering credentials. |
| **Session Pooler Target Parameters** | **PASS (Target Confirmed)** | Confirmed from user's Dashboard Connect output and Step 1 IPv4 TCP check: `aws-0-ap-south-1.pooler.supabase.com`, port `5432` (Shared/Session pooler, not port `6543`), database `postgres`, username `postgres.tbxnnhmkwtohcxlwhzza`. |
| **SSL Root Certificate Presence** | **PASS** | Verified on local disk at `C:\Users\Dhairya\mrj-certs\prod-ca-2021.crt` (also in `C:\Users\Dhairya\Downloads\prod-ca-2021.crt`). |
| **`DB_DIRECT_URL` Present in Antigravity Env** | **MISSING** | `[Environment]::GetEnvironmentVariable('DB_DIRECT_URL')` is empty in the current Antigravity process tree. |
| **`MRJ_BACKUP_PASSPHRASE` Present in Antigravity Env** | **MISSING** | `[Environment]::GetEnvironmentVariable('MRJ_BACKUP_PASSPHRASE')` is empty in the current Antigravity process tree. |
| **PostgreSQL Authentication** | **NOT TESTED** | Non-mutating `psql` connection check skipped because `DB_DIRECT_URL` is missing in the active process environment. |
| **SSL `verify-full` Handshake Verification** | **NOT TESTED** | Cannot execute TLS `verify-full` handshake until `DB_DIRECT_URL` is populated locally with `sslmode=verify-full&sslrootcert=C:/Users/Dhairya/mrj-certs/prod-ca-2021.crt`. |
| **No Data Export / No Archive Created** | **CONFIRMED** | Zero dumps, zero archives, zero destination folder creation, zero application table queries. |

---

## 1. Browser Dashboard Observation

- Built-in browser automation opened `https://supabase.com` and paused at the Supabase sign-in screen (`"Welcome back"` / `"Sign in to your account"`, `"Continue with GitHub"`, `"Continue with SSO"`, Email & Password `"Sign in"`).
- No UI actions were invented or claimed inside the Dashboard; the browser pane remains idle on the login screen in case you want to sign in there for visual inspection.
- However, your prior Dashboard Connect readout already confirmed the exact Session Pooler endpoint (`aws-0-ap-south-1.pooler.supabase.com`, port `5432`, database `postgres`, username `postgres.tbxnnhmkwtohcxlwhzza`), and `C:\Users\Dhairya\mrj-certs\prod-ca-2021.crt` is already present locally.

---

## 2. Exact Next Action Required (One Step at a Time)

### Single Next Step: Configure Ephemeral Local Variables With `verify-full` & Run the Non-Mutating Check

Open **Windows PowerShell** on your PC (**do not paste passwords or passphrases into chat**):

1. **Generate a unique `24+`-character backup passphrase locally** in PowerShell memory (save a copy in your password manager / vault, **never** inside `F:\maharaj-ji-ram-jyoti` or `C:\Users\Dhairya\mrj-backups`):
   ```powershell
   # Option 1: Generate a 32-char URL-safe random passphrase directly in PowerShell memory
   $bytes = New-Object byte[] 24
   [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
   $env:MRJ_BACKUP_PASSPHRASE = [Convert]::ToBase64String($bytes)
   Write-Output "Passphrase created in memory (copy from password manager prompt only; length >= 24: $($env:MRJ_BACKUP_PASSPHRASE.Length -ge 24))"
   ```
   *(If you already chose your own `24+`-character passphrase in a password manager, assign it instead: `$env:MRJ_BACKUP_PASSPHRASE = "<YOUR_24_PLUS_CHAR_PASSPHRASE>"`.)*

2. **Set `DB_DIRECT_URL` with strict SSL verification (`verify-full`)** using your already-downloaded `prod-ca-2021.crt` (remember to percent-encode any special characters in your database password, e.g. `@` -> `%40`, `#` -> `%23`, `/` -> `%2F`, `%` -> `%25`):
   ```powershell
   $env:DB_DIRECT_URL = "postgresql://postgres.tbxnnhmkwtohcxlwhzza:<URL_ENCODED_DB_PASSWORD>@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=verify-full&sslrootcert=C:/Users/Dhairya/mrj-certs/prod-ca-2021.crt"
   ```

3. **Run either:**
   - **Direct `psql` test in that same PowerShell window** (no Antigravity restart needed):
     ```powershell
     psql "$env:DB_DIRECT_URL" -v ON_ERROR_STOP=1 -Atc "SELECT current_database(), version(), now();"
     ```
     Reply with only the returned non-secret line (`postgres|PostgreSQL 17.12...|timestamp`).
   - **Or cold-restart Antigravity from that PowerShell window** if you want Antigravity itself to run the `psql` check and Step 2:
     ```powershell
     Get-Process -Name "Antigravity","language_server" -ErrorAction SilentlyContinue | Stop-Process -Force
     & "C:\Users\Dhairya\AppData\Local\Programs\antigravity\Antigravity.exe" "F:\maharaj-ji-ram-jyoti"
     ```

---

## Explicit Stop

Stopping at **Step 2B preflight (`NOT TESTED` for PostgreSQL auth and SSL `verify-full` while credentials remain `MISSING` in Antigravity process env)**. Wait for completion of Step 2A/2B verification and separate explicit user authorization before running any `pg_dump` export.
