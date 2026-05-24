# UXLens Backend

Node + Express API for the UXLens AI prototype, backed by **Neon** (serverless Postgres).

## Stack
- Node.js (ESM, native `--env-file` for env loading)
- Express 4
- `@neondatabase/serverless` — HTTP-based Postgres driver (no connection pools, works great on serverless platforms)

## One-time setup

### 1. Create a Neon database
1. Sign up at **https://neon.tech** (free, GitHub login works).
2. Click **New Project** → pick a region close to you → **Create**.
3. On the project dashboard, open **Connection Details**.
4. Choose the **Pooled connection** dropdown and copy the connection string (starts with `postgresql://`).

### 2. Wire it into the backend
```bash
cd backend
cp .env.example .env
# Open .env and paste the connection string into DATABASE_URL
```

### 3. Initialize the schema
```bash
npm install
npm run db:init   # runs src/schema.sql against your Neon DB
```
This creates the `findings` table and seeds three rows.

## Scripts
```bash
npm run dev     # start with --watch auto-reload (loads .env)
npm start       # start without watch
npm run db:init # apply src/schema.sql to the configured DATABASE_URL
```

Default port: **3001** (override with `PORT` env var).

## Endpoints
| Method | Path            | Description                                          |
| ------ | --------------- | ---------------------------------------------------- |
| GET    | `/api/health`   | Service + DB status, returns Neon's `NOW()`          |
| GET    | `/api/findings` | List all findings, newest first                      |
| POST   | `/api/findings` | Create a finding. Body: `{id, severity, title, description?}` |

## Layout
```
backend/
├── .env.example       # template — copy to .env locally
├── package.json
└── src/
    ├── server.js      # Express app + routes
    ├── db.js          # Neon client (reads DATABASE_URL)
    ├── schema.sql     # table definitions + seed data
    └── db-init.js     # one-shot runner for schema.sql
```

## Deploying
Because the Neon driver speaks HTTP (not raw TCP), this backend runs anywhere — Railway, Render, Fly, Vercel functions, etc. Just set `DATABASE_URL` in the host's env settings. **Never commit `.env`** (`.gitignore` already excludes it).
