// Repository: SQL access for findings + finding_integrations link join.
import { sql } from '../db.js';

const SELECT_WITH_JIRA = `
  SELECT f.*, j.external_id AS jira_key, j.external_url AS jira_url
  FROM findings f
  LEFT JOIN finding_integrations j ON j.finding_id = f.id AND j.provider = 'jira'
`;

export async function listFindings({ runId = null, includeDismissed = false } = {}) {
  // Hand-written branches so the tagged-template binding stays explicit.
  if (runId && includeDismissed) {
    return sql`
      SELECT f.*, j.external_id AS jira_key, j.external_url AS jira_url
      FROM findings f
      LEFT JOIN finding_integrations j ON j.finding_id = f.id AND j.provider = 'jira'
      WHERE f.run_id = ${runId}
      ORDER BY f.severity, f.created_at DESC`;
  }
  if (runId) {
    return sql`
      SELECT f.*, j.external_id AS jira_key, j.external_url AS jira_url
      FROM findings f
      LEFT JOIN finding_integrations j ON j.finding_id = f.id AND j.provider = 'jira'
      WHERE f.run_id = ${runId} AND f.status <> 'dismissed'
      ORDER BY f.severity, f.created_at DESC`;
  }
  if (includeDismissed) {
    return sql`
      SELECT f.*, j.external_id AS jira_key, j.external_url AS jira_url
      FROM findings f
      LEFT JOIN finding_integrations j ON j.finding_id = f.id AND j.provider = 'jira'
      ORDER BY f.created_at DESC`;
  }
  return sql`
    SELECT f.*, j.external_id AS jira_key, j.external_url AS jira_url
    FROM findings f
    LEFT JOIN finding_integrations j ON j.finding_id = f.id AND j.provider = 'jira'
    WHERE f.status <> 'dismissed'
    ORDER BY f.created_at DESC`;
}

export async function getFinding(id) {
  const [row] = await sql`SELECT * FROM findings WHERE id = ${id}`;
  return row || null;
}

export async function insertFinding(f) {
  const [row] = await sql`
    INSERT INTO findings (id, run_id, title, severity, category, wcag, quote, fix, code, test, confidence, impact, agent, component, pin_x, pin_y, scene)
    VALUES (${f.id}, ${f.run_id ?? null}, ${f.title}, ${f.severity}, ${f.category ?? null}, ${f.wcag ?? null}, ${f.quote ?? null}, ${f.fix ?? null}, ${f.code ?? null}, ${f.test ?? null}, ${f.confidence ?? null}, ${f.impact ?? null}, ${f.agent ?? null}, ${f.component ?? null}, ${f.pin_x ?? null}, ${f.pin_y ?? null}, ${f.scene ?? null})
    RETURNING *
  `;
  return row;
}

export async function setFindingStatus(id, status) {
  const [row] = await sql`UPDATE findings SET status = ${status} WHERE id = ${id} RETURNING *`;
  return row || null;
}

export async function deleteFindingsForRun(runId) {
  await sql`DELETE FROM findings WHERE run_id = ${runId}`;
}

// ─── finding_integrations link table ─────────────────────────────────
export async function getFindingIntegration(findingId, provider) {
  const [row] = await sql`
    SELECT external_id, external_url
    FROM finding_integrations
    WHERE finding_id = ${findingId} AND provider = ${provider}
  `;
  return row || null;
}

export async function upsertFindingIntegration(findingId, provider, externalId, externalUrl) {
  await sql`
    INSERT INTO finding_integrations (finding_id, provider, external_id, external_url)
    VALUES (${findingId}, ${provider}, ${externalId}, ${externalUrl})
    ON CONFLICT (finding_id, provider) DO UPDATE
      SET external_id = EXCLUDED.external_id, external_url = EXCLUDED.external_url
  `;
}
