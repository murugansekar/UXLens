// Audit AI calls: vision-findings + per-agent score generation.
// Pure functions — no DB writes, no trace writes. The pipeline orchestrates.
import { visionJSON, chatJSON } from './openai.service.js';

const VISION_MODEL = () => process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini';

const FINDINGS_SYSTEM = `You are an expert UX and accessibility auditor analyzing a screenshot.
Identify up to 20 of the most impactful UX or accessibility issues visible in the image. Prioritize by severity and confidence — return fewer if there aren't 20 worth flagging.

For each finding, return:
- title: short headline (max 90 chars), specific to the element
- severity: one of "critical" | "high" | "medium" | "low"
- category: one of "usability" | "accessibility" | "cognitive" | "mobile" | "performance"
- wcag: WCAG criterion if applicable (e.g. "1.4.3 Contrast (Minimum)"), else null
- quote: 1-2 sentences describing WHAT you see and WHY it's a problem
- fix: 1-2 sentences with a concrete code/design suggestion
- test: a single sentence describing how to verify the fix
- confidence: 0.0-1.0 (your certainty)
- pin_x: horizontal location of the issue in the image, as a percentage 0-100
- pin_y: vertical location of the issue in the image, as a percentage 0-100
- impact: a 1-2 word description (e.g. "Discoverability", "Screen reader", "Activation")

Return ONLY a JSON object: { "findings": [ ... ] }. No prose, no markdown fences.`;

export const VISION_MODEL_NAME = VISION_MODEL;

export async function fetchFindingsFromImage(imageUrl) {
  const parsed = await visionJSON({
    model:       VISION_MODEL(),
    system:      FINDINGS_SYSTEM,
    imageUrl,
    userPrompt:  'Analyze this screenshot and return findings as JSON.',
    temperature: 0.3,
    maxTokens:   2500,
  });
  if (!Array.isArray(parsed?.findings)) {
    throw new Error('OpenAI response missing findings array');
  }
  return parsed.findings;
}

// Static metadata for each scorecard. Score + breakdown numbers come from GPT.
export const SCORE_AGENT_META = {
  ux:         { title: 'Overall UX',       sub: 'Composite signal',                color: 'var(--ux-accent)',         dims: ['Usability','Accessibility','Cognitive'] },
  a11y:       { title: 'Accessibility',    sub: 'WCAG 2.1 AA',                     color: '#F65633',                  dims: ['Contrast','ARIA','Keyboard'] },
  perf:       { title: 'Performance',      sub: 'Core Web Vitals',                 color: '#0EA5E9',                  dims: ['LCP','INP','CLS'] },
  resilience: { title: 'Resilience',       sub: 'Empty · loading · error states',  color: 'var(--ss-positive-500)',   dims: ['Empty states','Loading','Error'] },
  cog:        { title: 'Cognitive load',   sub: 'Density & hierarchy',             color: '#7158F5',                  dims: ['Density','Hierarchy','Friction'] },
  mobile:     { title: 'Mobile readiness', sub: 'Touch · responsive',              color: 'var(--ss-warning-500)',    dims: ['Touch targets','Responsive','Viewport'] },
  seo:        { title: 'SEO',              sub: 'Meta, semantics, structured data',color: '#10B981',                  dims: ['Meta tags','Semantic HTML','Structured data'] },
};

const clampPct = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

// Ask GPT for per-agent scores (0-100) and 3-dim breakdowns for the run.
// Returns [{agent, title, sub, color, score, breakdown:[[label,score],...]}].
export async function generateScores(runAgents, findings) {
  const agents = (Array.isArray(runAgents) ? runAgents : []).filter((a) => SCORE_AGENT_META[a]);
  if (!agents.length) return [];

  const schemaHint = agents.map((a) => {
    const m = SCORE_AGENT_META[a];
    return `  "${a}": { "score": 0-100, "breakdown": [["${m.dims[0]}", 0-100], ["${m.dims[1]}", 0-100], ["${m.dims[2]}", 0-100]] }`;
  }).join(',\n');

  const findingSummary = findings.slice(0, 12).map((f) =>
    `- [${f.severity}/${f.category}] ${f.title}`,
  ).join('\n');

  const system = `You score a UX/accessibility audit. For each requested agent, output a JSON object with an overall 0-100 score and a 3-dimension breakdown. Lower is worse. Calibrate against the findings list — many critical/high findings of a category should pull that category's score down. Return ONLY a JSON object matching the requested schema. No prose.`;
  const user = `Audit findings:\n${findingSummary || '(no findings)'}\n\nReturn this exact JSON shape:\n{\n${schemaHint}\n}`;

  const parsed = await chatJSON({
    model:       VISION_MODEL(),
    system,
    user,
    temperature: 0.3,
  });

  return agents.map((a) => {
    const m = SCORE_AGENT_META[a];
    const entry = parsed[a] || {};
    const score = clampPct(entry.score);
    const rawBreakdown = Array.isArray(entry.breakdown) ? entry.breakdown : [];
    const breakdown = m.dims.map((dim, i) => {
      const pair = rawBreakdown[i];
      const val = Array.isArray(pair) ? pair[1] : (pair && typeof pair === 'object' ? pair.score : null);
      return [dim, clampPct(val ?? score)];
    });
    return { agent: a, title: m.title, sub: m.sub, color: m.color, score, breakdown };
  });
}
