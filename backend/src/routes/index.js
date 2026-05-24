// Mount all sub-routers under their /api prefixes.
import { Router } from 'express';
import authRoutes         from './auth.routes.js';
import healthRoutes       from './health.routes.js';
import runsRoutes         from './runs.routes.js';
import findingsRoutes     from './findings.routes.js';
import integrationsRoutes from './integrations.routes.js';
import uploadRoutes       from './upload.routes.js';

const router = Router();
router.use('/auth',         authRoutes);
router.use('/health',       healthRoutes);
router.use('/runs',         runsRoutes);
router.use('/findings',     findingsRoutes);
router.use('/integrations', integrationsRoutes);
router.use('/upload',       uploadRoutes);

export default router;
