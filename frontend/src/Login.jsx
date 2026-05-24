import { useState } from 'react';
import { apiUrl } from './api-base.js';

export default function Login({ onSuccess }) {
  const [pwd, setPwd] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ password: pwd }),
      });
      if (res.ok) {
        onSuccess();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Incorrect password.');
      }
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        background: '#0B0F14',
        color: '#E8EBF0',
        fontFamily: 'inherit',
      }}
    >
      <form
        onSubmit={submit}
        style={{
          width: 'min(360px, 100%)',
          padding: '28px 28px 24px',
          background: '#11161D',
          border: '1px solid #232A35',
          borderRadius: 12,
          boxShadow: '0 16px 40px rgba(0,0,0,0.4)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.01em' }}>UXLens AI</div>
          <div style={{ fontSize: 12, opacity: 0.6, marginTop: 4 }}>Enter your password to continue.</div>
        </div>

        <input
          type="password"
          autoFocus
          value={pwd}
          onChange={(e) => setPwd(e.target.value)}
          placeholder="Password"
          disabled={submitting}
          style={{
            height: 38,
            borderRadius: 8,
            border: '1px solid #303846',
            background: '#0B0F14',
            color: '#E8EBF0',
            padding: '0 12px',
            outline: 'none',
            fontSize: 13,
            fontFamily: 'inherit',
            opacity: submitting ? 0.6 : 1,
          }}
        />

        {error && (
          <div style={{ fontSize: 12, color: '#FCA5A5' }}>{error}</div>
        )}

        <button
          type="submit"
          disabled={submitting}
          style={{
            height: 38,
            borderRadius: 8,
            border: 'none',
            background: '#00828D',
            color: '#fff',
            fontWeight: 700,
            fontSize: 13,
            cursor: submitting ? 'wait' : 'pointer',
            fontFamily: 'inherit',
            opacity: submitting ? 0.7 : 1,
          }}
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
