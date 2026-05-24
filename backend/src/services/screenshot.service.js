// ScreenshotOne wrapper + helper to capture a URL and upload the PNG to Vercel Blob.
// Returns the public Blob URL.
import { uploadBlob, blobTokenConfigured } from './blob.service.js';

const ENDPOINT = 'https://api.screenshotone.com/take';

export function screenshotOneConfigured() {
  return !!process.env.SCREENSHOTONE_ACCESS_KEY;
}

export async function captureUrlToBlob(targetUrl) {
  if (!screenshotOneConfigured()) throw new Error('SCREENSHOTONE_ACCESS_KEY is not configured.');
  if (!blobTokenConfigured())      throw new Error('BLOB_READ_WRITE_TOKEN is not configured.');

  const params = new URLSearchParams({
    access_key:           process.env.SCREENSHOTONE_ACCESS_KEY,
    url:                  targetUrl,
    format:               'png',
    full_page:            'true',
    viewport_width:       '1440',
    viewport_height:      '900',
    block_ads:            'true',
    block_cookie_banners: 'true',
    cache:                'true',
  });

  const r = await fetch(`${ENDPOINT}?${params.toString()}`);
  if (!r.ok) {
    const text = await r.text().catch(() => '');
    throw new Error(`ScreenshotOne ${r.status}: ${text.slice(0, 300)}`);
  }
  const buf = Buffer.from(await r.arrayBuffer());
  const safeHost = (() => {
    try { return new URL(targetUrl).hostname.replace(/[^a-z0-9.-]/gi, '_'); }
    catch { return 'page'; }
  })();
  const blob = await uploadBlob(`captures/${Date.now()}-${safeHost}.png`, buf, 'image/png');
  return blob.url;
}
