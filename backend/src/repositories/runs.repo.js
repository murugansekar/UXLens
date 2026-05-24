// Repository: SQL access for runs + run_agents. No business logic.
import { sql } from '../db.js';
import { VALID_AGENTS } from '../constants.js';

export async function listRuns() {
  return sql`
    SELECT r.*,
           COALESCE(array_agg(ra.agent) FILTER (WHERE ra.agent IS NOT NULL), '{}') AS agents,
           (SELECT COUNT(*) FROM findings f WHERE f.run_id = r.id) AS total_findings
    FROM runs r
    LEFT JOIN run_agents ra ON ra.run_id = r.id
    GROUP BY r.id
    ORDER BY r.started_at DESC
  `;
}

export async function getRun(id) {
  const [row] = await sql`SELECT * FROM runs WHERE id = ${id}`;
  return row || null;
}

export async function getRunWithAgents(id) {
  const run = await getRun(id);
  if (!run) return null;
  run.agents = await listRunAgents(id);
  return run;
}

export async function insertRun({ id, name, subject, subject_url, type, device, started_by }) {
  const [row] = await sql`
    INSERT INTO runs (id, name, subject, subject_url, type, status, device, started_by)
    VALUES (${id}, ${name}, ${subject}, ${subject_url ?? null}, ${type}, 'queued', ${device ?? null}, ${started_by ?? null})
    RETURNING *
  `;
  return row;
}

export async function updateRunFields(id, { name, subject, subject_url, type, device, started_by }) {
  const [row] = await sql`
    UPDATE runs SET
      name        = COALESCE(${name ?? null},        name),
      subject     = COALESCE(${subject ?? null},     subject),
      subject_url = COALESCE(${subject_url ?? null}, subject_url),
      type        = COALESCE(${type ?? null},        type),
      device      = COALESCE(${device ?? null},      device),
      started_by  = COALESCE(${started_by ?? null},  started_by)
    WHERE id = ${id}
    RETURNING *
  `;
  return row || null;
}

export async function deleteRun(id) {
  await sql`DELETE FROM runs WHERE id = ${id}`;
}

export async function listRunAgents(runId) {
  const rows = await sql`SELECT agent FROM run_agents WHERE run_id = ${runId}`;
  return rows.map((r) => r.agent);
}

export async function replaceRunAgents(runId, agents) {
  await sql`DELETE FROM run_agents WHERE run_id = ${runId}`;
  const valid = (Array.isArray(agents) ? agents : []).filter((a) => VALID_AGENTS.includes(a));
  for (const agent of valid) {
    await sql`INSERT INTO run_agents (run_id, agent) VALUES (${runId}, ${agent}) ON CONFLICT DO NOTHING`;
  }
  return valid;
}

// ─── status transitions used by the audit pipeline ───────────────────
export async function markRunRunning(id) {
  await sql`UPDATE runs SET status = 'running' WHERE id = ${id}`;
}

export async function markRunComplete(id, score) {
  await sql`UPDATE runs SET status = 'complete', score = ${score}, completed_at = NOW() WHERE id = ${id}`;
}

export async function markRunFailed(id) {
  await sql`UPDATE runs SET status = 'failed', completed_at = NOW() WHERE id = ${id}`;
}

export async function setRunSubjectUrl(id, subjectUrl) {
  await sql`UPDATE runs SET subject_url = ${subjectUrl} WHERE id = ${id}`;
}

// Reset a run to 'queued' so it can be re-audited.
export async function resetRunForReaudit(id) {
  await sql`UPDATE runs SET status = 'queued', score = NULL, completed_at = NULL WHERE id = ${id}`;
}

// Startup cleanup: mark stale running/queued runs as failed.
export async function recoverStaleRuns(intervalSql = '5 minutes') {
  return sql`
    UPDATE runs SET status = 'failed', completed_at = NOW()
    WHERE (status = 'running' AND started_at < NOW() - INTERVAL '5 minutes')
       OR (status = 'queued'  AND started_at < NOW() - INTERVAL '5 minutes')
    RETURNING id, status
  `;
}
