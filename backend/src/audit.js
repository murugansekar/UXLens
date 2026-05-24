// Compatibility shim — the audit pipeline now lives at pipelines/audit.pipeline.js.
// Existing `import { runAudit } from './audit.js'` keeps working.
export { runAudit } from './pipelines/audit.pipeline.js';
