// Centralized base URL for backend calls. In dev (no VITE_API_BASE_URL) we use
// the empty string so /api/... goes through Vite's proxy. In prod we point at
// the deployed backend.
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
export const apiUrl = (path) => `${API_BASE}${path}`;
