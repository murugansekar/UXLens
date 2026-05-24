// Entry point. Wires middleware, mounts routes, runs startup cleanup, starts listening.
// All real logic lives in routes/ → controllers/ → services/ + repositories/.

import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import { requireAuth } from './middleware/auth.js';
import apiRoutes from './routes/index.js';
import { recoverStaleRuns } from './repositories/runs.repo.js';

const app = express();
const PORT = process.env.PORT || 3001;

// CORS — credentials must be allowed so the session cookie flows. Origins
// come from the ALLOWED_ORIGINS env var (comma-separated). In dev we allow
// Vite's default localhost:5173 by default.
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    // Server-to-server / curl / same-origin: no Origin header — allow.
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    return cb(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Trust the proxy in front of us (Render/Railway/Fly all sit behind one) so
// `secure` cookies and `req.ip` work correctly.
app.set('trust proxy', 1);

// Auth gate runs before route matching. PUBLIC_PATHS bypass it.
app.use(requireAuth);

// Everything is under /api/*.
app.use('/api', apiRoutes);

// On startup: mark any run left in 'running' or 'queued' for >5 minutes as failed.
// Protects against crashes mid-audit and stale records from before the audit pipeline existed.
(async () => {
  try {
    const stuck = await recoverStaleRuns();
    if (stuck.length) console.log(`[startup] marked ${stuck.length} stuck runs as failed`);
  } catch (e) {
    console.warn('[startup] recovery query failed:', e.message);
  }
})();

app.listen(PORT, () => {
  console.log(`uxlens-backend listening on http://localhost:${PORT}`);
});
