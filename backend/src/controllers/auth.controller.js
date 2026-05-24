import crypto from 'node:crypto';
import {
  SESSION_COOKIE, SESSION_TTL_MS,
  signSession, verifySession,
} from '../middleware/auth.js';

export function login(req, res) {
  const { password } = req.body ?? {};
  const expected = process.env.MS_SECRET;
  if (!expected) return res.status(500).json({ error: 'MS_SECRET is not configured on the server.' });
  if (typeof password !== 'string' || password.length === 0) {
    return res.status(400).json({ error: 'password is required' });
  }
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!ok) return res.status(401).json({ error: 'incorrect password' });

  res.cookie(SESSION_COOKIE, signSession(Date.now()), cookieOptions());
  res.json({ ok: true });
}

export function me(req, res) {
  res.json({ authed: verifySession(req.cookies?.[SESSION_COOKIE]) });
}

export function logout(_req, res) {
  // clearCookie must use the same flags as the original cookie, otherwise some
  // browsers (esp. Chromium with sameSite=none) won't actually delete it.
  res.clearCookie(SESSION_COOKIE, cookieOptions());
  res.json({ ok: true });
}

// Cookie attributes for the session cookie. In production the frontend and
// backend live on different origins (Vercel + Render), so the cookie must be
// sameSite=none + secure. Locally we use sameSite=lax so it works without HTTPS.
function cookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure:   isProd,
    maxAge:   SESSION_TTL_MS,
    path:     '/',
  };
}
