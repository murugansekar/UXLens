// Thin wrapper around OpenAI chat completions. Throws on non-2xx so callers
// can map to user-facing errors.

const ENDPOINT = 'https://api.openai.com/v1/chat/completions';

export function openAIConfigured() {
  return !!process.env.OPENAI_API_KEY;
}

// Generic chat-completion call returning a parsed JSON object.
// Pass `messages` for full control, or `system`/`user` for the common case.
export async function chatJSON({ model, system, user, temperature = 0.4, maxTokens, messages }) {
  if (!openAIConfigured()) throw new Error('OPENAI_API_KEY is not configured.');

  const finalMessages = messages || [
    { role: 'system', content: system },
    { role: 'user',   content: user   },
  ];

  const r = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      temperature,
      ...(maxTokens ? { max_tokens: maxTokens } : {}),
      messages: finalMessages,
    }),
  });

  if (!r.ok) {
    const text = await r.text().catch(() => '');
    const err = new Error(`OpenAI ${r.status}: ${text.slice(0, 500)}`);
    err.status = r.status;
    err.body = text;
    throw err;
  }

  const data = await r.json();
  const raw = data?.choices?.[0]?.message?.content;
  if (!raw) {
    const err = new Error('OpenAI returned empty content');
    err.raw = data;
    throw err;
  }
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch {
    const err = new Error('OpenAI response was not valid JSON');
    err.raw = raw;
    throw err;
  }
  return parsed;
}

// Vision call: sends a system prompt + an image URL and returns parsed JSON.
export async function visionJSON({ model, system, imageUrl, userPrompt = 'Analyze this image and return findings as JSON.', temperature = 0.3, maxTokens = 2500 }) {
  return chatJSON({
    model,
    temperature,
    maxTokens,
    messages: [
      { role: 'system', content: system },
      {
        role: 'user',
        content: [
          { type: 'text', text: userPrompt },
          { type: 'image_url', image_url: { url: imageUrl, detail: 'high' } },
        ],
      },
    ],
  });
}
