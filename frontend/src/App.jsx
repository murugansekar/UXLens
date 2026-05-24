import { useEffect, useState } from 'react';
import Login from './Login.jsx';
import { API_BASE, apiUrl } from './api-base.js';

export default function App() {
  const [authState, setAuthState] = useState('checking'); // 'checking' | 'authed' | 'guest'

  useEffect(() => {
    fetch(apiUrl('/api/auth/me'), { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => setAuthState(d.authed ? 'authed' : 'guest'))
      .catch(() => setAuthState('guest'));
  }, []);

  if (authState === 'checking') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#0B0F14', color: '#E8EBF0', fontSize: 13 }}>
        Loading…
      </div>
    );
  }

  if (authState === 'guest') {
    return <Login onSuccess={() => setAuthState('authed')} />;
  }

  // Build the iframe URL with query params for everything the prototype
  // can't read from import.meta.env directly (GitHub link + backend base URL).
  const protoParams = new URLSearchParams();
  if (import.meta.env.VITE_GITHUB_URL) protoParams.set('gh', import.meta.env.VITE_GITHUB_URL);
  if (API_BASE)                        protoParams.set('api', API_BASE);
  const qs = protoParams.toString();

  return (
    <iframe
      title="UXLens prototype"
      src={`/proto/index.html${qs ? `?${qs}` : ''}`}
      style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
    />
  );
}
