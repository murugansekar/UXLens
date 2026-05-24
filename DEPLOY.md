# Deploying UXLens AI

Target setup:
- **Frontend** → Vercel (free tier, auto-deploy from GitHub)
- **Backend** → Render (free tier, auto-deploy from GitHub)
- **DB** → Neon (already managed; no deploy needed)
- **Blob storage** → Vercel Blob (already managed)

The frontend and backend live on **different origins** in production, so the session cookie uses `sameSite=none; secure`. Both code paths (CORS + cookie + API base URL) are already wired — you just need to set the right env vars.

---

## 0. Prerequisites

- Code pushed to GitHub (any visibility — public or private)
- Existing accounts: Neon, Vercel (for Blob), OpenAI, ScreenshotOne
- A Render account (sign up at https://render.com — GitHub login works)

---

## 1. Deploy the backend to Render

### 1a. Create the service

1. Render dashboard → **New +** → **Web Service**
2. Connect your GitHub repo → pick this repo
3. Configure:
   - **Name**: `uxlens-backend` (or anything; this becomes part of the URL: `https://uxlens-backend.onrender.com`)
   - **Region**: closest to your users
   - **Branch**: `main`
   - **Root Directory**: `backend`
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free (or paid for no cold-starts)

### 1b. Add environment variables

Under **Environment** → **Add Environment Variable**, add each of these:

| Key | Value | Source |
|----|------|--------|
| `NODE_ENV` | `production` | (literal) |
| `DATABASE_URL` | `postgresql://…?sslmode=require` | Neon → Connection Details → Pooled connection |
| `MS_SECRET` | a long random string | The shared login password |
| `SESSION_SECRET` | a different long random string | Used to sign session cookies (optional — defaults to `MS_SECRET`) |
| `OPENAI_API_KEY` | `sk-proj-…` | https://platform.openai.com/api-keys |
| `BLOB_READ_WRITE_TOKEN` | `vercel_blob_rw_…` | Vercel dashboard → Storage → your Blob store → `.env.local` tab |
| `SCREENSHOTONE_ACCESS_KEY` | the access key | https://screenshotone.com → Dashboard |
| `ALLOWED_ORIGINS` | *(set this AFTER step 2 — see below)* | Your Vercel URL |

Click **Create Web Service**. Render will build and deploy. First build takes ~2 min.

Once it's up, note the URL: `https://uxlens-backend.onrender.com` (or whatever name you chose).

### 1c. Run the database schema (one-time)

The DB tables don't exist yet on a fresh Neon project. Open Render → your service → **Shell** tab, and run:

```
npm run db:init
```

Watch for `✓ CREATE TABLE …` lines. Errors here are usually `DATABASE_URL` typos — fix and re-run.

---

## 2. Deploy the frontend to Vercel

### 2a. Create the project

1. Vercel dashboard → **Add New** → **Project**
2. Import your GitHub repo
3. Configure:
   - **Framework Preset**: Vite (auto-detected)
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build` (default)
   - **Output Directory**: `dist` (default)

### 2b. Add environment variables

Under **Environment Variables**:

| Key | Value |
|----|------|
| `VITE_API_BASE_URL` | `https://uxlens-backend.onrender.com` (your Render URL from step 1) |
| `VITE_GITHUB_URL` | `https://github.com/your-org/your-repo` (or omit) |

Click **Deploy**. First build takes ~1 min.

Once it's up, note the URL: `https://uxlens.vercel.app` (or whatever Vercel assigned).

---

## 3. Close the loop — point the backend at the frontend

The backend currently rejects requests from unknown origins. Add the Vercel URL to `ALLOWED_ORIGINS`:

1. Render → your service → **Environment** → edit `ALLOWED_ORIGINS`
2. Set it to:
   ```
   https://uxlens.vercel.app
   ```
   (Comma-separated if you have preview deploys too: `https://uxlens.vercel.app,https://uxlens-staging.vercel.app`)
3. Save → Render redeploys automatically (~30 s)

---

## 4. Verify

1. Open `https://uxlens.vercel.app` → you should see the login screen
2. Sign in with `MS_SECRET` → the app loads
3. Create a new review with any URL → audit runs, findings appear in 30–60 s
4. Open DevTools → **Application** → **Cookies** → confirm `ux_session` cookie is set on the **backend** domain (uxlens-backend.onrender.com)

---

## 5. Common gotchas

| Symptom | Fix |
|--------|-----|
| Login returns 401 with correct password | `MS_SECRET` differs between local and Render — set it on Render. |
| Login succeeds but `/api/auth/me` says `authed: false` on reload | Cookie isn't being sent. Confirm: backend `NODE_ENV=production`, frontend served over HTTPS, both URLs in `ALLOWED_ORIGINS`. |
| Audit creates a run but it stays `queued` forever | OpenAI or ScreenshotOne keys missing/invalid on Render. Check Render logs. |
| CORS error in browser console | `ALLOWED_ORIGINS` doesn't include the exact origin (with protocol, no trailing slash). |
| `db: error` in `/api/health` | `DATABASE_URL` is wrong, or Neon project is paused — open Neon console and resume. |
| Render service sleeps (free tier) | First request after idle takes ~30 s. Upgrade to a paid plan ($7/mo) or use a free uptime-pinger (cron-job.org) to keep it warm. |

---

## 6. Recurring deploys

After the initial setup, every push to `main` auto-deploys:
- Frontend (Vercel) rebuilds in ~30 s
- Backend (Render) rebuilds + restarts in ~90 s

Preview deploys (other branches, PRs): Vercel creates them automatically. Add their URLs to `ALLOWED_ORIGINS` if you need them to talk to the backend.

---

## 7. Rolling back

- **Vercel**: dashboard → Deployments → click the previous build → **Promote to Production**
- **Render**: dashboard → Events tab → previous deploy → **Rollback**
- **Neon**: branching lets you roll the DB back too (Neon → Branches → restore)

---

## What's NOT covered here

- **Custom domain**: both Vercel and Render support it — add via their dashboards, update `ALLOWED_ORIGINS` to the new origin.
- **Multiple environments** (staging/prod): create a second Render + Vercel project pair, point them at the `staging` branch.
- **Secrets rotation**: change `MS_SECRET` / `SESSION_SECRET` → all sessions invalidated → users re-login.
- **CSRF**: single-user shared-password setup has minimal exposure; if you ever support multiple users with shared logins from other sites, add a CSRF token.
