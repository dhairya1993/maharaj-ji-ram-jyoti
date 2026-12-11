# GitHub Home & Office Workflow — Maharaj Ji Ram Jyoti

**Repository:** `https://github.com/dhairya1993/maharaj-ji-ram-jyoti`  
**Active Integration Branch:** `supabase-mumbai-integration`  
**Supabase Region:** Mumbai (`ap-south-1`)  
**Rule:** Never commit `.env`, `.env.local`, `SUPABASE_SERVICE_ROLE_KEY`, database passwords, `node_modules/`, or `.next/`.

---

## 1. First-Time Office Computer Setup

1. **Install prerequisites:**
   - Install **Git** (`git --version`)
   - Install **Node.js LTS** (`20.9+` or `22` / `24` LTS) and **npm** (`node -v`, `npm -v`)
   - Install **Antigravity** and sign in to GitHub (`dhairya1993`)
2. **Clone the repository:**
   ```bash
   git clone https://github.com/dhairya1993/maharaj-ji-ram-jyoti.git
   cd maharaj-ji-ram-jyoti
   ```
3. **Check out the integration branch:**
   ```bash
   git fetch origin
   git checkout supabase-mumbai-integration
   ```
4. **Install exact locked dependencies:**
   ```bash
   npm ci
   ```
5. **Create a separate local `.env.local` (never copied via Git):**
   - Copy `.env.example` to `.env.local`.
   - Add the **Mumbai (`ap-south-1`)** Supabase public values from the Supabase Dashboard (**Project Settings → API**):
     ```env
     NEXT_PUBLIC_SITE_URL=
     NEXT_PUBLIC_SUPABASE_URL=https://YOUR_MUMBAI_PROJECT_REF.supabase.co
     NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_MUMBAI_PUBLISHABLE_OR_ANON_KEY
     ```
   - Never place `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` browser/public variables or commit it to Git.
6. **Verify local baseline before making changes:**
   ```bash
   npm test
   npm run typecheck
   npm run lint
   npm run build
   ```

---

## 2. Daily Workflow (Home or Office)

### Before Editing
1. Verify you are on the expected branch and pull the latest remote commits:
   ```bash
   git status
   git checkout supabase-mumbai-integration
   git pull origin supabase-mumbai-integration
   ```
2. If `package-lock.json` changed in the pulled commits, run:
   ```bash
   npm ci
   ```

### After Editing
1. Run all local verification gates:
   ```bash
   npm test
   npm run typecheck
   npm run lint
   npm run build
   ```
2. Inspect tracked and untracked files to ensure no secrets or build artifacts are included:
   ```bash
   git status
   git diff
   ```
3. Stage, commit with a clear message, and push:
   ```bash
   git add <files>
   git commit -m "chore: describe your verified change"
   git push origin supabase-mumbai-integration
   ```

---

## 3. Avoiding Simultaneous Conflicting Edits Between Home & Office

1. **One active computer at a time on a branch:** Always `git commit` and `git push` before leaving home or leaving the office; never leave uncommitted edits behind when switching machines.
2. **Always `git pull` before starting work:** Never start editing stale local files without fetching and pulling `origin/supabase-mumbai-integration`.
3. **Never use `git push --force` or `git reset --hard` on shared branches:** If two commits ever diverge, use `git fetch origin` and inspect `git log --oneline --graph --all` or `git pull --rebase` / merge cleanly after backing up local work.
4. **Keep `.env.local` strictly per-machine:** `.env.local` is ignored by `.gitignore` and must be maintained separately on your home PC and office PC.
5. **Use short-lived feature branches for parallel work:** If you intentionally work on two independent tasks across machines, create a branch off `supabase-mumbai-integration` (e.g., `git checkout -b feat/my-task`) and merge only after checks pass.
6. **Never merge into `main` or deploy to production without explicit review and passing release checks.**
