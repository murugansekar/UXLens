import { sql } from '../db.js';

export async function listRunScores(runId) {
  return sql`
    SELECT agent, title, score, sub, color, breakdown
    FROM run_scores
    WHERE run_id = ${runId}
    ORDER BY agent
  `;
}

export async function upsertRunScore(runId, score) {
  await sql`
    INSERT INTO run_scores (run_id, agent, title, score, sub, color, breakdown)
    VALUES (${runId}, ${score.agent}, ${score.title}, ${score.score}, ${score.sub}, ${score.color}, ${JSON.stringify(score.breakdown)}::jsonb)
    ON CONFLICT (run_id, agent) DO UPDATE
      SET title=EXCLUDED.title, score=EXCLUDED.score, sub=EXCLUDED.sub,
          color=EXCLUDED.color, breakdown=EXCLUDED.breakdown
  `;
}
