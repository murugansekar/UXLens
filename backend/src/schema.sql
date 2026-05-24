-- ─── runs ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS runs (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  subject      TEXT NOT NULL,
  type         TEXT NOT NULL CHECK (type IN ('url','image')),
  status       TEXT NOT NULL DEFAULT 'queued'
                 CHECK (status IN ('queued','running','complete','failed')),
  score        INTEGER CHECK (score BETWEEN 0 AND 100),
  device       TEXT,
  started_by   TEXT,
  started_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  -- For image-type runs, the public URL of the uploaded screenshot (Vercel Blob).
  subject_url  TEXT
);

-- For existing databases that pre-date subject_url:
ALTER TABLE runs ADD COLUMN IF NOT EXISTS subject_url TEXT;

-- ─── run_agents (which agents ran for each run) ───────────────────────
CREATE TABLE IF NOT EXISTS run_agents (
  run_id  TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  agent   TEXT NOT NULL
            CHECK (agent IN ('ux','a11y','perf','resilience','cog','mobile','seo','qa','system')),
  PRIMARY KEY (run_id, agent)
);

-- ─── findings ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS findings (
  id          TEXT PRIMARY KEY,
  run_id      TEXT REFERENCES runs(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  severity    TEXT NOT NULL
                CHECK (severity IN ('critical','high','medium','low','info')),
  category    TEXT
                CHECK (category IN ('usability','accessibility','performance','resilience','cognitive','mobile','seo')),
  wcag        TEXT,
  quote       TEXT,
  fix         TEXT,
  code        TEXT,
  test        TEXT,
  confidence  NUMERIC(3,2) CHECK (confidence BETWEEN 0 AND 1),
  impact      TEXT,
  agent       TEXT,
  component   TEXT,
  pin_x       NUMERIC(5,2) CHECK (pin_x BETWEEN 0 AND 100),
  pin_y       NUMERIC(5,2) CHECK (pin_y BETWEEN 0 AND 100),
  scene       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_findings_run_id   ON findings(run_id);
CREATE INDEX IF NOT EXISTS idx_findings_severity ON findings(severity);

-- Triage status for each finding. open by default; accepted = confirmed valid;
-- dismissed = false positive. Hidden from the default dashboard list when dismissed.
ALTER TABLE findings ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'open'
  CHECK (status IN ('open','accepted','dismissed'));

-- ─── trace_steps (live agent thinking feed) ──────────────────────────
CREATE TABLE IF NOT EXISTS trace_steps (
  id        SERIAL PRIMARY KEY,
  run_id    TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  seq       INTEGER NOT NULL,
  t_offset  TEXT NOT NULL,
  agent     TEXT NOT NULL,
  kind      TEXT NOT NULL
              CHECK (kind IN ('init','nav','scan','finding','observe','action','reason','done')),
  text      TEXT NOT NULL,
  sev       TEXT
              CHECK (sev IN ('critical','high','medium','low','info')),
  UNIQUE (run_id, seq)
);

CREATE INDEX IF NOT EXISTS idx_trace_steps_run_id ON trace_steps(run_id);

-- ─── finding_commentary (AI-generated multi-agent commentary) ──────
CREATE TABLE IF NOT EXISTS finding_commentary (
  finding_id  TEXT PRIMARY KEY REFERENCES findings(id) ON DELETE CASCADE,
  -- JSON object: { ux: "...", a11y: "...", cog: "...", qa: "..." }
  commentary  JSONB NOT NULL,
  model       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── integrations (per-provider connection config) ──────────────────
-- Single-row-per-provider (e.g. 'jira', 'bitbucket'). Config stored as
-- JSONB. Plaintext — same trust boundary as MS_SECRET on the backend.
CREATE TABLE IF NOT EXISTS integrations (
  provider   TEXT PRIMARY KEY,
  config     JSONB NOT NULL DEFAULT '{}'::jsonb,
  enabled    BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Link findings to Jira issues we've created. Idempotency: one row per
-- (finding_id, provider) so we don't double-create.
CREATE TABLE IF NOT EXISTS finding_integrations (
  finding_id   TEXT NOT NULL REFERENCES findings(id) ON DELETE CASCADE,
  provider     TEXT NOT NULL,
  external_id  TEXT NOT NULL,
  external_url TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (finding_id, provider)
);

-- ─── run_scores (per-agent scorecards for the dashboard) ─────────────
CREATE TABLE IF NOT EXISTS run_scores (
  run_id    TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  agent     TEXT NOT NULL
              CHECK (agent IN ('ux','a11y','perf','resilience','cog','mobile','seo','qa')),
  title     TEXT NOT NULL,
  score     INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
  sub       TEXT,
  color     TEXT,
  -- Array of [label, score] pairs, e.g. [["Contrast",58],["ARIA",72]]
  breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  PRIMARY KEY (run_id, agent)
);
