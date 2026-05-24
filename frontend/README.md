# UXLens Frontend

Vite + React shell that hosts the UXLens AI design prototype and talks to the Node backend.

## Stack
- React 18
- Vite 5
- lucide-react (icons)

## Scripts
```bash
npm install     # install dependencies
npm run dev     # start dev server (HMR)
npm run build   # production build to dist/
npm run preview # preview the production build
```

Default port: **5173**.

## API proxy
`vite.config.js` proxies `/api/*` → `http://localhost:3001`, so the backend must be running for API calls (e.g. `/api/health`) to resolve.

## Layout
```
frontend/
├── index.html
├── vite.config.js
├── package.json
├── public/
│   └── proto/          # original Babel-standalone prototype (served as static assets)
└── src/
    ├── main.jsx        # React entry
    ├── App.jsx         # Shell: API health banner + embeds /proto
    └── index.css
```

## Prototype vs. shell
- `src/` is the real React app (modular, ES imports).
- `public/proto/` is the original prototype kept verbatim. It loads via Babel-standalone in the browser. `App.jsx` embeds it in an iframe so you can keep iterating on either side independently.
