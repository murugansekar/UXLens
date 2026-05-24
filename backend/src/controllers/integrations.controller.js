import {
  listIntegrations, getIntegration, upsertIntegration,
} from '../repositories/integrations.repo.js';
import { KNOWN_PROVIDERS } from '../constants.js';

const SECRET_FIELDS = ['apiToken', 'appPassword', 'token', 'password'];
function redact(config) {
  if (!config) return {};
  const out = { ...config };
  for (const k of SECRET_FIELDS) {
    if (typeof out[k] === 'string' && out[k]) out[k] = '••••••••';
  }
  return out;
}

export async function index(_req, res) {
  try {
    const rows = await listIntegrations();
    res.json({
      integrations: rows.map((r) => ({
        provider: r.provider,
        enabled: r.enabled,
        updated_at: r.updated_at,
        config: redact(r.config),
      })),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

export async function show(req, res) {
  if (!KNOWN_PROVIDERS.has(req.params.provider)) {
    return res.status(404).json({ error: 'unknown provider' });
  }
  try {
    const row = await getIntegration(req.params.provider);
    if (!row) return res.json({ provider: req.params.provider, enabled: false, config: {} });
    res.json({
      provider: row.provider, enabled: row.enabled, updated_at: row.updated_at,
      config: redact(row.config),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
}

export async function upsert(req, res) {
  const provider = req.params.provider;
  if (!KNOWN_PROVIDERS.has(provider)) return res.status(404).json({ error: 'unknown provider' });
  const { config = {}, enabled = true } = req.body ?? {};
  if (typeof config !== 'object' || Array.isArray(config)) {
    return res.status(400).json({ error: 'config must be an object' });
  }
  try {
    const existing = await getIntegration(provider);
    const merged = { ...(existing?.config || {}) };
    for (const [k, v] of Object.entries(config)) {
      // Skip masked values so we don't overwrite the real secret with bullets.
      if (typeof v === 'string' && /^•+$/.test(v)) continue;
      merged[k] = v;
    }
    const row = await upsertIntegration(provider, merged, enabled);
    res.json({
      provider: row.provider, enabled: row.enabled, updated_at: row.updated_at,
      config: redact(row.config),
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
}
