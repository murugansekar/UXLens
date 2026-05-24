import { getFinding } from '../repositories/findings.repo.js';
import { getCachedCommentary, upsertCommentary } from '../repositories/commentary.repo.js';
import { chatJSON } from '../services/openai.service.js';

const SYSTEM_PROMPT = `You are a multi-agent UX review assistant. For a single UX/accessibility finding, produce concise commentary from 4 reviewer lenses:
- ux: UX reviewer perspective (visual hierarchy, discoverability, conventions)
- a11y: accessibility specialist (WCAG, screen readers, keyboard, contrast)
- cog: cognitive-load reviewer (clarity, friction, attention budget)
- qa: QA / automation lens (regression tests this should trigger, priority)

Each commentary must be 1-2 sentences, specific to the finding (no generic platitudes). Return ONLY a JSON object with keys ux, a11y, cog, qa — no prose around it.`;

export async function getReasoning(req, res) {
  const fid = req.params.id;
  const refresh = req.query.refresh === '1';
  try {
    if (!refresh) {
      const cached = await getCachedCommentary(fid);
      if (cached) {
        return res.json({
          commentary: cached.commentary, model: cached.model,
          cached: true, created_at: cached.created_at,
        });
      }
    }
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: 'OPENAI_API_KEY is not configured on the server.' });
    }
    const finding = await getFinding(fid);
    if (!finding) return res.status(404).json({ error: 'finding not found' });

    const userPayload = {
      id: finding.id,
      title: finding.title,
      severity: finding.severity,
      category: finding.category,
      wcag: finding.wcag,
      quote: finding.quote,
      fix: finding.fix,
      component: finding.component,
      impact: finding.impact,
      confidence: finding.confidence,
    };
    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    let parsed;
    try {
      parsed = await chatJSON({
        model,
        system: SYSTEM_PROMPT,
        user: `Finding to analyze:\n\n${JSON.stringify(userPayload, null, 2)}`,
        temperature: 0.4,
      });
    } catch (err) {
      return res.status(502).json({ error: err.message, raw: err.raw });
    }

    const clean = {
      ux:   String(parsed.ux   ?? '').trim(),
      a11y: String(parsed.a11y ?? '').trim(),
      cog:  String(parsed.cog  ?? '').trim(),
      qa:   String(parsed.qa   ?? '').trim(),
    };
    await upsertCommentary(fid, clean, model);
    res.json({ commentary: clean, model, cached: false });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
