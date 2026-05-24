import { pingDb } from '../repositories/health.repo.js';

export async function getHealth(_req, res) {
  try {
    const dbTime = await pingDb();
    res.json({ status: 'ok', service: 'uxlens-backend', db: 'connected', dbTime });
  } catch (err) {
    res.status(500).json({ status: 'degraded', db: 'error', error: err.message });
  }
}
