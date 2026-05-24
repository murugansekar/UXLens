# UXLens AI

## The Problem
### Your releases don't fail on code. They fail on the last 5%.

Low-contrast buttons. Missing labels. Broken keyboard flows. Ambiguous error states. The defects that derail UAT aren't logic bugs — they're the unglamorous layer that human reviewers catch late, if at all. Every late catch becomes a re-work loop: review, file, fix, retest. **A defect found in UAT costs 10–15× more than the same defect caught at design time** — and most teams burn two to three sprint days per release on issues that take seconds to flag against the rendered UI.

---

## The Market Signal
### The bugs blocking your release are the same ones hurting your traffic.

Google ranks the things humans struggle with. Lighthouse Accessibility and SEO scores share roots — semantic HTML, heading hierarchy, alt text, focus order. **95.9% of the top million websites fail WCAG, averaging 56 errors per page.** Core Web Vitals are a confirmed ranking factor; pages that hit "Good" thresholds see a ~10% organic-traffic lift. Sites that fail accessibility lose conversions on signup, demo, and checkout flows — Forrester pegs the recovered lift at 25–35%. The cost of ignoring this isn't just a delayed release — it's lost reach, lost trials, and growing legal exposure (ADA digital-accessibility suits doubled to **4,600+ in 2024**).

---

## Why We Built UXLens AI
### One audit. One minute. The lenses that matter most.

UXLens AI is a multi-agent UX and accessibility reviewer that runs against any URL or screenshot in under a minute. Each finding ships with pin coordinates on the actual page, severity ranking, a one-sentence cause, a concrete fix, and a ready-to-use test case. One click pushes them straight into Jira — no new tool, no new workflow, no onboarding tax.

---

## The Advantage
### Quality as a number on your dashboard, not a meeting on your calendar.

- **Shift defects left** — catch UAT-blockers at design and PR time, not the week before launch
- **Make quality measurable** — every release gets a 0–100 score across six lenses; set thresholds, track trends, tie to ship/no-ship
- **Stay ahead of risk** — every finding cites the WCAG criterion, creating an audit trail before lawyers ask for one
- **One PR, two wins** — the same semantic HTML and accessibility fixes that pass UAT also lift Lighthouse SEO scores, driving organic traffic and conversion as a side effect
- **One source of truth** — designers, devs, QA, and PMs triage from the same finding list, not five different Slack threads
- **Marginal cost ≈ free** — under a cent per audit; a team shipping weekly spends less than five dollars a quarter

---

Prototype workspace for a usability & accessibility review tool. Split into a React frontend and a Node backend.

## Project layout
```
.
├── frontend/               # Vite + React app (port 5173)
│   ├── src/                # React shell (entry, App)
│   └── public/proto/       # Original Babel-standalone prototype (served as static)
├── backend/                # Node + Express API (port 3001)
│   └── src/server.js
├── .gitignore
└── README.md               # ← you are here
```

### What is what
- **frontend/src** — the real React app. Currently a thin shell with an API health banner that embeds the prototype.
- **frontend/public/proto** — the original design prototype (HTML + JSX loaded via Babel-standalone). Kept intact so design iteration isn't blocked on porting. Lives behind `/proto/index.html`.
- **backend/src/server.js** — Express server exposing `/api/*` routes (currently `/api/health`, `/api/findings`).
- Vite proxy: every `/api/*` request from the React app is forwarded to `http://localhost:3001`, so there's no CORS friction in dev.

## Prerequisites
- Node.js 18+ (tested on 18.20)
- npm 10+

## First-time setup
```bash
cd backend  && npm install && cd ..
cd frontend && npm install && cd ..
```

### Database (Neon)
The backend uses [Neon](https://neon.tech) — serverless Postgres with a free tier. Full walkthrough in [backend/README.md](backend/README.md#one-time-setup). TL;DR:
1. Create a free Neon project, copy the pooled connection string.
2. `cd backend && cp .env.example .env` and paste it into `DATABASE_URL`.
3. `npm run db:init` to create the `findings` table.

## Run the app (two terminals)
**Terminal 1 — backend:**
```bash
cd backend
npm run dev          # http://localhost:3001
```

**Terminal 2 — frontend:**
```bash
cd frontend
npm run dev          # http://localhost:5173
```

Open http://localhost:5173 — the top banner should show `API: ok · uxlens-backend` and the prototype renders below.

## One-liner (background both)
```bash
(cd backend && npm run dev &) && (cd frontend && npm run dev &)
```
Stop them later with:
```bash
lsof -ti:3001,5173 | xargs kill
```

## Production build
```bash
cd frontend && npm run build     # outputs dist/
cd backend  && npm start         # serve the API
```
(You'd typically serve `frontend/dist` from a static host or wire Express to serve it — not configured yet.)

## See also
- [frontend/README.md](frontend/README.md) — frontend-specific scripts and layout
- [backend/README.md](backend/README.md) — backend endpoints and scripts
