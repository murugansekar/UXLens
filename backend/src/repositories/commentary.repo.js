import { sql } from '../db.js';

export async function getCachedCommentary(findingId) {
  const [row] = await sql`
    SELECT commentary, model, created_at
    FROM finding_commentary
    WHERE finding_id = ${findingId}
  `;
  return row || null;
}

export async function upsertCommentary(findingId, commentary, model) {
  await sql`
    INSERT INTO finding_commentary (finding_id, commentary, model)
    VALUES (${findingId}, ${JSON.stringify(commentary)}::jsonb, ${model})
    ON CONFLICT (finding_id) DO UPDATE
      SET commentary = EXCLUDED.commentary, model = EXCLUDED.model, created_at = NOW()
  `;
}
