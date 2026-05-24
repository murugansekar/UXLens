import {
  listFindings, getFinding, insertFinding, setFindingStatus,
  getFindingIntegration, upsertFindingIntegration,
} from '../repositories/findings.repo.js';
import { getIntegration } from '../repositories/integrations.repo.js';
import { createJiraIssueForFinding } from '../services/jira.service.js';
import { VALID_FINDING_STATUS } from '../constants.js';

export async function index(req, res) {
  try {
    const { runId, includeDismissed } = req.query;
    const rows = await listFindings({
      runId: runId || null,
      includeDismissed: includeDismissed === '1',
    });
    res.json({ findings: rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

export async function show(req, res) {
  try {
    const row = await getFinding(req.params.id);
    if (!row) return res.status(404).json({ error: 'finding not found' });
    res.json(row);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

export async function create(req, res) {
  const body = req.body ?? {};
  if (!body.id || !body.title || !body.severity) {
    return res.status(400).json({ error: 'id, title, and severity are required' });
  }
  try {
    const row = await insertFinding(body);
    res.status(201).json(row);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

export async function patch(req, res) {
  const { status } = req.body ?? {};
  if (!VALID_FINDING_STATUS.includes(status)) {
    return res.status(400).json({ error: "status must be 'open', 'accepted', or 'dismissed'" });
  }
  try {
    const row = await setFindingStatus(req.params.id, status);
    if (!row) return res.status(404).json({ error: 'finding not found' });
    res.json(row);
  } catch (err) { res.status(500).json({ error: err.message }); }
}

// POST /api/findings/:id/jira — create or return existing Jira link.
export async function sendToJira(req, res) {
  const findingId = req.params.id;
  try {
    const existing = await getFindingIntegration(findingId, 'jira');
    if (existing) {
      return res.json({
        ok: true, alreadyLinked: true,
        external_id: existing.external_id, external_url: existing.external_url,
      });
    }

    const finding = await getFinding(findingId);
    if (!finding) return res.status(404).json({ error: 'finding not found' });

    const intg = await getIntegration('jira');
    if (!intg || !intg.enabled) {
      return res.status(400).json({ error: 'Jira not configured. Open Settings to add credentials.' });
    }
    const result = await createJiraIssueForFinding(finding, intg.config);
    await upsertFindingIntegration(findingId, 'jira', result.external_id, result.external_url);
    res.status(201).json({ ok: true, ...result });
  } catch (err) {
    const status = err.status || 500;
    res.status(status).json({ error: err.message });
  }
}
