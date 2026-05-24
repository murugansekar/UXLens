// Audit pipeline orchestrator. Owns the *sequence* of steps; delegates
// HTTP/AI calls to services and persistence to repositories. No SQL, no
// `fetch()` directly inside this file.
//
// Fire-and-forget from the runs controller. Errors are caught and recorded
// as 'failed' status on the run so the UI can surface them.

import {
  getRun,
  listRunAgents,
  markRunRunning,
  markRunComplete,
  markRunFailed,
  setRunSubjectUrl,
} from '../repositories/runs.repo.js';
import { insertFinding } from '../repositories/findings.repo.js';
import { insertTraceStep } from '../repositories/trace.repo.js';
import { upsertRunScore } from '../repositories/scores.repo.js';

import { captureUrlToBlob } from '../services/screenshot.service.js';
import {
  fetchFindingsFromImage,
  generateScores,
  VISION_MODEL_NAME,
} from '../services/audit.service.js';

import { VALID_SEVERITIES } from '../constants.js';

const SEV_AGENT_MAP = {
  usability:     'UX Reviewer',
  accessibility: 'Accessibility',
  performance:   'Performance',
  resilience:    'Resilience',
  cognitive:     'Cognitive Load',
  mobile:        'Mobile readiness',
  seo:           'SEO',
};
const SEV_RANK = { critical: 4, high: 3, medium: 2, low: 1, info: 0 };
const SEV_WEIGHTS = { critical: 15, high: 8, medium: 3, low: 1, info: 0 };
const VALID_CATEGORIES = ['usability', 'accessibility', 'performance', 'resilience', 'cognitive', 'mobile', 'seo'];
const MAX_FINDINGS_PER_RUN = 20;

function clamp(n, lo, hi) {
  const v = Number(n);
  if (!Number.isFinite(v)) return null;
  return Math.max(lo, Math.min(hi, v));
}

function normalizeFinding(runId, raw, idx) {
  const sev = VALID_SEVERITIES.includes(raw.severity) ? raw.severity : 'medium';
  const cat = VALID_CATEGORIES.includes(raw.category) ? raw.category : 'usability';
  return {
    id:         `F-${runId.replace(/^r-/, '')}-${String(idx + 1).padStart(2, '0')}`,
    run_id:     runId,
    title:      String(raw.title || 'Untitled finding').slice(0, 200),
    severity:   sev,
    category:   cat,
    wcag:       raw.wcag      ? String(raw.wcag).slice(0, 80)        : null,
    quote:      raw.quote     ? String(raw.quote)                    : null,
    fix:        raw.fix       ? String(raw.fix)                      : null,
    code:       raw.code      ? String(raw.code)                     : null,
    test:       raw.test      ? String(raw.test)                     : null,
    confidence: clamp(raw.confidence, 0, 1) ?? 0.7,
    impact:     raw.impact    ? String(raw.impact).slice(0, 60)      : null,
    agent:      SEV_AGENT_MAP[cat] || 'UX Reviewer',
    component:  raw.component ? String(raw.component).slice(0, 120)  : null,
    pin_x:      clamp(raw.pin_x, 0, 100),
    pin_y:      clamp(raw.pin_y, 0, 100),
    scene:      'uploaded',
  };
}

// Sort by severity desc, then confidence desc, then truncate.
function rankAndCap(rawFindings) {
  return rawFindings
    .slice()
    .sort((a, b) => {
      const sa = SEV_RANK[a.severity] ?? 0;
      const sb = SEV_RANK[b.severity] ?? 0;
      if (sb !== sa) return sb - sa;
      return (Number(b.confidence) || 0) - (Number(a.confidence) || 0);
    })
    .slice(0, MAX_FINDINGS_PER_RUN);
}

function computeOverallScore(findings) {
  const penalty = findings.reduce((acc, f) => acc + (SEV_WEIGHTS[f.severity] || 0), 0);
  return Math.max(0, Math.min(100, 100 - penalty));
}

// Trace-step writer that auto-increments seq + timestamps for the prototype.
function makeTracer(runId) {
  let seq = 1;
  return async (agent, kind, text, sev = null) => {
    const tOffset = new Date().toISOString().slice(14, 19); // mm:ss in UTC
    await insertTraceStep({ runId, seq: seq++, tOffset, agent, kind, text, sev });
  };
}

export async function runAudit(runId) {
  const trace = makeTracer(runId);
  try {
    const run = await getRun(runId);
    if (!run) throw new Error(`run ${runId} not found`);
    if (run.type !== 'image' && run.type !== 'url') {
      throw new Error(`unsupported run type: ${run.type}`);
    }

    await markRunRunning(runId);
    await trace('system', 'init', `Audit started for ${run.subject || runId}`);

    // For URL runs, capture a fresh screenshot via ScreenshotOne and store as subject_url.
    let imageUrl = run.subject_url;
    if (run.type === 'url') {
      await trace('system', 'nav', `Rendering ${run.subject} via ScreenshotOne`);
      imageUrl = await captureUrlToBlob(run.subject);
      await setRunSubjectUrl(runId, imageUrl);
      await trace('system', 'scan', 'Captured screenshot stored to Blob');
    } else {
      if (!imageUrl) throw new Error('image run is missing subject_url');
      await trace('system', 'nav', 'Loading uploaded screenshot from Blob storage');
    }

    await trace('ux', 'scan', `Sending image to ${VISION_MODEL_NAME()} for multi-lens analysis`);
    const rawFindings = await fetchFindingsFromImage(imageUrl);
    await trace('ux', 'reason', `Model returned ${rawFindings.length} candidate findings`);

    const capped = rankAndCap(rawFindings);
    if (capped.length < rawFindings.length) {
      await trace('system', 'reason', `Capped at ${MAX_FINDINGS_PER_RUN} findings (dropped ${rawFindings.length - capped.length} lower-priority)`);
    }
    const findings = capped.map((f, i) => normalizeFinding(runId, f, i));

    for (const f of findings) {
      try { await insertFinding(f); }
      catch (e) { console.warn(`[audit] ${runId} insert finding failed:`, e.message); }
      await trace(f.category === 'accessibility' ? 'a11y' : 'ux', 'finding', f.title, f.severity);
    }

    // Scorecards via GPT — best-effort. Failure doesn't fail the audit.
    try {
      const agents = await listRunAgents(runId);
      if (agents.length) {
        await trace('system', 'reason', `Generating scorecards for ${agents.length} agents`);
        const scores = await generateScores(agents, findings);
        for (const s of scores) await upsertRunScore(runId, s);
      }
    } catch (e) {
      console.warn(`[audit] ${runId} scorecards failed:`, e.message);
      await trace('system', 'reason', `Scorecards skipped: ${e.message.slice(0, 120)}`);
    }

    const overall = computeOverallScore(findings);
    await markRunComplete(runId, overall);
    await trace('system', 'done', `Audit complete · ${findings.length} findings · score ${overall}`);
  } catch (err) {
    console.error(`[audit] ${runId} failed:`, err.message);
    try {
      await markRunFailed(runId);
      await trace('system', 'done', `Audit failed: ${err.message.slice(0, 200)}`);
    } catch { /* swallow secondary errors */ }
  }
}
