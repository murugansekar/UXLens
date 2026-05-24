// Shared constants used across layers.

export const VALID_AGENTS = ['ux', 'a11y', 'perf', 'resilience', 'cog', 'mobile', 'seo', 'qa', 'system'];

export const VALID_RUN_TYPES   = ['url', 'image'];
export const VALID_RUN_STATUS  = ['queued', 'running', 'complete', 'failed'];
export const VALID_SEVERITIES  = ['critical', 'high', 'medium', 'low', 'info'];
export const VALID_FINDING_STATUS = ['open', 'accepted', 'dismissed'];

export const KNOWN_PROVIDERS = new Set(['jira', 'bitbucket']);

export const SEV_TO_JIRA_PRIORITY = {
  critical: 'Highest', high: 'High', medium: 'Medium', low: 'Low', info: 'Lowest',
};
