import { listRunScores } from '../repositories/scores.repo.js';

export async function getScores(req, res) {
  try {
    res.json({ scores: await listRunScores(req.params.id) });
  } catch (err) { res.status(500).json({ error: err.message }); }
}
