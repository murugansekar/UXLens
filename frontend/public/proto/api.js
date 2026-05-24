// Tiny API client. Loaded as a regular script so it's available as window.api.
//
// In dev, requests go to /api/* which Vite proxies to the Express backend.
// In prod, the React shell passes ?api=<backend-url> in the iframe src, and we
// prefix every request with that base URL (cross-origin). If not present, we
// fall back to the relative /api which still works for same-origin deploys.
(function () {
  const BASE = (() => {
    try {
      const fromShell = new URLSearchParams(window.location.search).get('api');
      if (fromShell) return fromShell.replace(/\/+$/, '') + '/api';
    } catch {}
    return '/api';
  })();

  async function request(path, opts = {}) {
    const res = await fetch(BASE + path, {
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      ...opts,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    if (res.status === 401) {
      // Session expired or never logged in — bounce up to the shell.
      try { window.parent?.location?.reload(); } catch {}
      throw new Error('unauthorized');
    }
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`API ${res.status} ${res.statusText}: ${text}`);
    }
    return res.json();
  }

  window.api = {
    health:        ()        => request('/health'),
    listRuns:      ()        => request('/runs').then((d) => d.runs),
    getRun:        (id)      => request(`/runs/${id}`),
    createRun:     (body)    => request('/runs', { method: 'POST', body }),
    updateRun:     (id, body)=> request(`/runs/${id}`, { method: 'PUT', body }),
    deleteRun:     (id)      => request(`/runs/${id}`, { method: 'DELETE' }),
    reaudit:       (id)      => request(`/runs/${id}/audit`, { method: 'POST' }),
    listFindings:  (runId, opts={}) => {
      const params = new URLSearchParams();
      if (runId) params.set('runId', runId);
      if (opts.includeDismissed) params.set('includeDismissed', '1');
      const qs = params.toString();
      return request(qs ? `/findings?${qs}` : '/findings').then((d) => d.findings);
    },
    getFinding:    (id)      => request(`/findings/${id}`),
    createFinding: (body)    => request('/findings', { method: 'POST', body }),
    updateFinding: (id, body)=> request(`/findings/${id}`, { method: 'PATCH', body }),
    getTrace:      (runId)   => request(`/runs/${runId}/trace`).then((d) => d.trace),
    getScores:     (runId)   => request(`/runs/${runId}/scores`).then((d) => d.scores),
    getReasoning:  (findingId, opts={}) => request(`/findings/${findingId}/reasoning${opts.refresh ? '?refresh=1' : ''}`),
    getIntegration:  (provider)       => request(`/integrations/${provider}`),
    saveIntegration: (provider, body) => request(`/integrations/${provider}`, { method: 'PUT', body }),
    sendToJira:      (findingId)      => request(`/findings/${findingId}/jira`, { method: 'POST' }),
    uploadImage:   async (file) => {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(BASE + '/upload', { method: 'POST', credentials: 'include', body: form });
      if (!res.ok) throw new Error(`Upload ${res.status}: ${await res.text()}`);
      return res.json(); // { url, pathname, size, contentType }
    },
  };
})();
