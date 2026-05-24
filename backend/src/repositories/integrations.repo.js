import { sql } from '../db.js';

export async function listIntegrations() {
  return sql`SELECT provider, config, enabled, updated_at FROM integrations`;
}

export async function getIntegration(provider) {
  const [row] = await sql`
    SELECT provider, config, enabled, updated_at
    FROM integrations
    WHERE provider = ${provider}
  `;
  return row || null;
}

export async function upsertIntegration(provider, mergedConfig, enabled) {
  const [row] = await sql`
    INSERT INTO integrations (provider, config, enabled, updated_at)
    VALUES (${provider}, ${JSON.stringify(mergedConfig)}::jsonb, ${enabled}, NOW())
    ON CONFLICT (provider) DO UPDATE
      SET config = EXCLUDED.config, enabled = EXCLUDED.enabled, updated_at = NOW()
    RETURNING provider, config, enabled, updated_at
  `;
  return row;
}
