// Session cookie sign/verify + middleware gating /api/* routes.
import crypto from 'node:crypto';

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const SESSION_COOKIE = 'ux_session';

function sessionSecret() {
  return process.env.SESSION_SECRET || process.env.MS_SECRET || '';
}

export function signSession(issuedAtMs) {
  const sig = crypto.createHmac('sha256', sessionSecret()).update(String(issuedAtMs)).digest('hex');
  return `${issuedAtMs}.${sig}`;
}

export function verifySession(cookie) {
  if (!cookie || typeof cookie !== 'string') return false;
  const [issuedStr, sig] = cookie.split('.');
  const issued = Number(issuedStr);
  if (!issued || !sig) return false;
  if (Date.now() - issued > SESSION_TTL_MS) return false;
  const expected = crypto.createHmac('sha256', sessionSecret()).update(String(issued)).digest('hex');
  try { return crypto.timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex')); }
  catch { return false; }
}

// Public paths bypass the gate. Everything else under /api/* requires a valid session cookie.
const PUBLIC_PATHS = new Set(['/api/auth/login', '/api/auth/me', '/api/health']);

export function requireAuth(req, res, next) {
  if (!req.path.startsWith('/api/')) return next();
  if (PUBLIC_PATHS.has(req.path)) return next();
  if (verifySession(req.cookies?.[SESSION_COOKIE])) return next();
  return res.status(401).json({ error: 'unauthorized' });
}
