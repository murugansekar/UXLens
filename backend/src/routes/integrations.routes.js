import { Router } from 'express';
import * as ctrl from '../controllers/integrations.controller.js';

const router = Router();
router.get('/',           ctrl.index);
router.get('/:provider',  ctrl.show);
router.put('/:provider',  ctrl.upsert);
export default router;
