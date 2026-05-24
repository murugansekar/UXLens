import { Router } from 'express';
import * as runs   from '../controllers/runs.controller.js';
import * as scores from '../controllers/scores.controller.js';
import * as trace  from '../controllers/trace.controller.js';

const router = Router();
router.get('/',            runs.index);
router.post('/',           runs.create);
router.get('/:id',         runs.show);
router.put('/:id',         runs.update);
router.delete('/:id',      runs.destroy);
router.post('/:id/audit',  runs.reaudit);

router.get('/:id/scores',  scores.getScores);
router.get('/:id/trace',   trace.getTrace);

export default router;
