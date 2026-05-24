import { sql } from '../db.js';

export async function listTraceSteps(runId) {
  return sql`SELECT * FROM trace_steps WHERE run_id = ${runId} ORDER BY seq ASC`;
}

export async function deleteTraceForRun(runId) {
  await sql`DELETE FROM trace_steps WHERE run_id = ${runId}`;
}

export async function insertTraceStep({ runId, seq, tOffset, agent, kind, text, sev = null }) {
  await sql`
    INSERT INTO trace_steps (run_id, seq, t_offset, agent, kind, text, sev)
    VALUES (${runId}, ${seq}, ${tOffset}, ${agent}, ${kind}, ${text}, ${sev})
    ON CONFLICT (run_id, seq) DO NOTHING
  `;
}
