import { Router } from 'express';
import * as findings  from '../controllers/findings.controller.js';
import * as reasoning from '../controllers/reasoning.controller.js';

const router = Router();
router.get('/',                  findings.index);
router.post('/',                 findings.create);
router.get('/:id',               findings.show);
router.patch('/:id',             findings.patch);
router.get('/:id/reasoning',     reasoning.getReasoning);
router.post('/:id/jira',         findings.sendToJira);
export default router;
