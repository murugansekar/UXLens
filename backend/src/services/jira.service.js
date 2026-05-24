import { SEV_TO_JIRA_PRIORITY } from '../constants.js';

// Create a Jira issue from a finding using the provided integration config.
// Returns { external_id, external_url }. Throws on validation/Jira errors.
export async function createJiraIssueForFinding(finding, config) {
  const { baseUrl, email, apiToken, projectKey, issueType } = config || {};
  if (!baseUrl || !email || !apiToken || !projectKey) {
    const err = new Error('Jira config is incomplete. Settings → Jira requires base URL, email, API token, and project key.');
    err.status = 400;
    throw err;
  }

  const auth = Buffer.from(`${email}:${apiToken}`).toString('base64');
  const summary = `[${finding.severity.toUpperCase()}] ${finding.title}`.slice(0, 240);
  const descriptionLines = [
    finding.quote || finding.title,
    '',
    finding.fix       ? `*Suggested fix:* ${finding.fix}` : null,
    finding.test      ? `*Test:* ${finding.test}` : null,
    finding.wcag      ? `*WCAG:* ${finding.wcag}` : null,
    finding.component ? `*Component:* ${finding.component}` : null,
    '',
    `_Reported by UXLens AI · finding ${finding.id}_`,
  ].filter(Boolean);

  const payload = {
    fields: {
      project:   { key: projectKey },
      summary,
      issuetype: { name: issueType || 'Task' },
      priority:  { name: SEV_TO_JIRA_PRIORITY[finding.severity] || 'Medium' },
      description: {
        type: 'doc',
        version: 1,
        content: descriptionLines.map((line) => ({
          type: 'paragraph',
          content: line ? [{ type: 'text', text: line }] : [],
        })),
      },
    },
  };

  const apiBase = baseUrl.replace(/\/+$/, '');
  const r = await fetch(`${apiBase}/rest/api/3/issue`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!r.ok) {
    const text = await r.text().catch(() => '');
    const err = new Error(`Jira ${r.status}: ${text.slice(0, 400)}`);
    err.status = 502;
    throw err;
  }
  const data = await r.json();
  const issueKey = data.key;
  return { external_id: issueKey, external_url: `${apiBase}/browse/${issueKey}` };
}
