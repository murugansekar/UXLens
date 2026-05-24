// Mock data: reviews, findings, agent traces, generated test cases.
// Everything here is referenced by the screens. Keep keys stable.

// ─── Findings ────────────────────────────────────────────────────────
// FINDINGS is now backend-driven; bootstrapData() populates window.FINDINGS
// from /api/findings before first render. Default empty until fetch resolves.
const FINDINGS = [];


// RUNS and HERO_RUN are now backend-driven; bootstrapData() populates
// window.RUNS and window.HERO_RUN from /api/runs before first render.
const RUNS = [];
const HERO_RUN = null;

// TRACE_STEPS is now backend-driven; bootstrapData() populates window.TRACE_STEPS
// from /api/runs/:id/trace for the hero run. Default empty until fetch resolves.
const TRACE_STEPS = [];

// Score cards per run, lazy-loaded from /api/runs/:id/scores.
// Shape: { [runId]: [ {agent, title, score, sub, color, breakdown}, ... ] }
const RUN_SCORES = {};

// ─── Sidebar items (legacy — retained for the sidebar's pill metadata) ─
const NAV_ITEMS = [
  { id:'findings', icon:'list-checks', label:'Dashboard' },
  { id:'finding',  icon:'file-search', label:'Detail', sub:true },
  { id:'mobile',   icon:'smartphone',  label:'Mobile preview' },
];

// ─── Severity helpers ─────────────────────────────────────────────────
const SEV = {
  critical: { color:'#DC2626', bg:'#FEE2E2', label:'Critical', icon:'shield-alert' },
  high:     { color:'#EA580C', bg:'#FFEDD5', label:'High',     icon:'alert-triangle' },
  medium:   { color:'#D97706', bg:'#FEF3C7', label:'Medium',   icon:'alert-circle' },
  low:      { color:'#0284C7', bg:'#E0F2FE', label:'Low',      icon:'info' },
};
// In dark mode we want richer backgrounds:
const SEV_DARK = {
  critical: { color:'#FCA5A5', bg:'rgba(220,38,38,0.20)' },
  high:     { color:'#FDBA74', bg:'rgba(234,88,12,0.20)' },
  medium:   { color:'#FCD34D', bg:'rgba(217,119,6,0.22)' },
  low:      { color:'#7DD3FC', bg:'rgba(2,132,199,0.22)' },
};
function sevToken(sev, dark){
  return { ...SEV[sev], ...(dark ? SEV_DARK[sev] : {}) };
}

const AGENT_META = {
  ux:         { label:'UX Reviewer',     icon:'eye',           color:'var(--ss-accent-500)' },
  a11y:       { label:'Accessibility',   icon:'accessibility', color:'var(--ss-primary-500)' },
  perf:       { label:'Performance',     icon:'gauge',         color:'#0EA5E9' },
  resilience: { label:'Resilience',      icon:'shield-check',  color:'var(--ss-positive-500)' },
  cog:        { label:'Cognitive Load',  icon:'brain',         color:'var(--ss-warning-500)' },
  mobile:     { label:'Mobile readiness',icon:'smartphone',    color:'var(--ss-negative-500)' },
  seo:        { label:'SEO',             icon:'search',        color:'#10B981' },
  qa:         { label:'Automation test cases', icon:'beaker',  color:'#7158F5' },
  system:     { label:'System',          icon:'cpu',           color:'var(--ss-secondary-500)' },
};

Object.assign(window, {
  FINDINGS, RUNS, HERO_RUN, TRACE_STEPS, RUN_SCORES, NAV_ITEMS,
  SEV, sevToken, AGENT_META,
});

// Lazy-loader for per-run score cards. Cached in window.RUN_SCORES.
// Pass `{force:true}` to bypass the cache (e.g. after a re-audit).
// Returns an array of {agent,title,score,sub,color,breakdown} or [] on failure.
window.getRunScores = async function(runId, opts={}){
  if (!runId || !window.api) return [];
  if (!opts.force && window.RUN_SCORES[runId]) return window.RUN_SCORES[runId];
  try {
    const scores = await window.api.getScores(runId);
    window.RUN_SCORES[runId] = Array.isArray(scores) ? scores : [];
    return window.RUN_SCORES[runId];
  } catch (err) {
    console.warn(`[scores] failed for ${runId}:`, err.message);
    window.RUN_SCORES[runId] = [];
    return [];
  }
};

// ─── Backend bootstrap ───────────────────────────────────────────────
// Fetches runs / findings / trace from the Express + Neon backend and
// rebinds window.RUNS / window.FINDINGS / window.HERO_RUN / window.TRACE_STEPS
// before the React app first renders.
//
// If the backend is unreachable, we silently fall back to the mock arrays
// above so the prototype keeps working offline.
function relativeWhen(iso){
  if(!iso) return '—';
  const then = new Date(iso).getTime();
  const diff = Math.max(0, Date.now() - then);
  const m = Math.round(diff/60000);
  if(m < 1)   return 'just now';
  if(m < 60)  return `${m} min ago`;
  const h = Math.round(m/60);
  if(h < 24)  return `${h}h ago`;
  const d = Math.round(h/24);
  if(d === 1) return 'Yesterday';
  if(d < 7)   return `${d} days ago`;
  return new Date(iso).toLocaleDateString();
}

function adaptRun(r){
  return {
    id:          r.id,
    name:        r.name,
    subject:     r.subject,
    subject_url: r.subject_url || null,
    type:        r.type,
    status:   r.status,
    score:    r.score,
    device:   r.device,
    who:      r.started_by,
    when:     relativeWhen(r.completed_at || r.started_at),
    agents:   r.agents || [],
    total:    Number(r.total_findings || 0),
  };
}

function adaptFinding(f){
  return {
    id:          f.id,
    run_id:      f.run_id || null,
    title:       f.title,
    severity:    f.severity,
    status:      f.status || 'open',
    jira_key:    f.jira_key || null,
    jira_url:    f.jira_url || null,
    category:    f.category,
    wcag:        f.wcag,
    quote:       f.quote,
    fix:         f.fix,
    code:        f.code,
    test:        f.test,
    confidence:  f.confidence != null ? Number(f.confidence) : null,
    impact:      f.impact,
    agent:       f.agent,
    component:   f.component,
    pin: (f.pin_x != null && f.pin_y != null)
            ? { x: Number(f.pin_x), y: Number(f.pin_y), scene: f.scene }
            : null,
    relatedCount: 0,
  };
}

// Expose adapters so other modules (e.g. app.jsx refreshRuns) can reuse them.
window._adaptRun = adaptRun;
window._adaptFinding = adaptFinding;

window.bootstrapData = async function(){
  if(!window.api) return; // api.js failed to load — keep mocks
  try {
    const [runs, findings] = await Promise.all([
      window.api.listRuns(),
      window.api.listFindings(),
    ]);
    if(Array.isArray(runs) && runs.length){
      window.RUNS = runs.map(adaptRun);
      window.HERO_RUN = window.RUNS[0];
    }
    if(Array.isArray(findings) && findings.length){
      window.FINDINGS = findings.map(adaptFinding);
    }
    // Trace + scorecards for the hero run.
    if(window.HERO_RUN){
      try {
        const trace = await window.api.getTrace(window.HERO_RUN.id);
        if(Array.isArray(trace) && trace.length){
          window.TRACE_STEPS = trace.map(t => ({
            t:     t.t_offset,
            agent: t.agent,
            kind:  t.kind,
            text:  t.text,
            sev:   t.sev || undefined,
          }));
        }
      } catch(e){ console.warn('[bootstrap] trace fetch failed:', e.message); }
      await window.getRunScores(window.HERO_RUN.id);
    }
    console.log(`[bootstrap] loaded ${window.RUNS.length} runs · ${window.FINDINGS.length} findings`);
  } catch(err) {
    console.warn('[bootstrap] backend unreachable, using mock data:', err.message);
  }
};
