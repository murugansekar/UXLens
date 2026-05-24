import {
  listRuns, getRun, getRunWithAgents, insertRun, updateRunFields,
  deleteRun, listRunAgents, replaceRunAgents, resetRunForReaudit,
} from '../repositories/runs.repo.js';
import { deleteFindingsForRun } from '../repositories/findings.repo.js';
import { deleteTraceForRun } from '../repositories/trace.repo.js';
import { deleteBlob, blobTokenConfigured } from '../services/blob.service.js';
import { runAudit } from '../pipelines/audit.pipeline.js';
import { VALID_RUN_TYPES } from '../constants.js';

function defaultRunName() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `Review ${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export async function index(_req, res) {
  try {
    res.json({ runs: await listRuns() });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

export async function show(req, res) {
  try {
    const run = await getRunWithAgents(req.params.id);
    if (!run) return res.status(404).json({ error: 'run not found' });
    res.json(run);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

export async function create(req, res) {
  const { name, subject, type, device, started_by, agents, subject_url } = req.body ?? {};
  if (!subject || !type) return res.status(400).json({ error: 'subject and type are required' });
  if (!VALID_RUN_TYPES.includes(type)) return res.status(400).json({ error: "type must be 'url' or 'image'" });

  const id = `r-${Date.now().toString().slice(-6)}`;
  try {
    const run = await insertRun({
      id,
      name: name || defaultRunName(),
      subject, subject_url, type, device, started_by,
    });
    run.agents = Array.isArray(agents) ? await replaceRunAgents(id, agents) : [];

    // Fire-and-forget audit when there's something to analyze.
    const canAudit = (type === 'image' && run.subject_url) || (type === 'url' && run.subject);
    if (canAudit) runAudit(id).catch((err) => console.error('[audit] uncaught', err));

    res.status(201).json(run);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

export async function update(req, res) {
  const body = req.body ?? {};
  if (body.type && !VALID_RUN_TYPES.includes(body.type)) {
    return res.status(400).json({ error: "type must be 'url' or 'image'" });
  }
  try {
    const exists = await getRun(req.params.id);
    if (!exists) return res.status(404).json({ error: 'run not found' });

    const run = await updateRunFields(req.params.id, body);
    run.agents = Array.isArray(body.agents)
      ? await replaceRunAgents(req.params.id, body.agents)
      : await listRunAgents(req.params.id);
    res.json(run);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

export async function destroy(req, res) {
  try {
    const run = await getRun(req.params.id);
    if (!run) return res.status(404).json({ error: 'run not found' });

    if (run.subject_url && blobTokenConfigured()) {
      try { await deleteBlob(run.subject_url); }
      catch (e) { console.warn(`[delete-run] blob cleanup failed for ${run.id}:`, e.message); }
    }
    await deleteRun(req.params.id);
    res.json({ ok: true, deleted: req.params.id });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

export async function reaudit(req, res) {
  try {
    const run = await getRun(req.params.id);
    if (!run) return res.status(404).json({ error: 'run not found' });
    const canAudit = (run.type === 'image' && run.subject_url) || (run.type === 'url' && run.subject);
    if (!canAudit) {
      return res.status(400).json({ error: 'run is missing target (subject_url for image, subject for url)' });
    }
    await deleteFindingsForRun(req.params.id);
    await deleteTraceForRun(req.params.id);
    await resetRunForReaudit(req.params.id);
    runAudit(req.params.id).catch((err) => console.error('[audit] uncaught', err));
    res.status(202).json({ ok: true, run_id: req.params.id });
  } catch (err) { res.status(500).json({ error: err.message }); }
}
