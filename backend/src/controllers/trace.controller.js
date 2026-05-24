import { listTraceSteps } from '../repositories/trace.repo.js';

export async function getTrace(req, res) {
  try {
    res.json({ trace: await listTraceSteps(req.params.id) });
  } catch (err) { res.status(500).json({ error: err.message }); }
}
