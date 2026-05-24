-- Optional seed data. Safe to re-run.

INSERT INTO runs (id, name, subject, type, status, score, device, started_by, completed_at) VALUES
  ('r-9012', 'Survey Builder — pre-release audit', 'app.uxlens.com/builder', 'url',   'complete', 72, 'Desktop · 1440',    'JS', NOW() - INTERVAL '12 minutes'),
  ('r-9011', 'Audience flow — keyboard nav',       'app.uxlens.com/audience','url',   'complete', 84, 'Desktop · 1440',    'MS', NOW() - INTERVAL '1 hour'),
  ('r-9010', 'NPS dashboard mockup v3',            'nps-dashboard-v3.png',   'image', 'complete', 68, 'Image · 1920×1200', 'OP', NOW() - INTERVAL '4 hours')
ON CONFLICT (id) DO NOTHING;

INSERT INTO run_agents (run_id, agent) VALUES
  ('r-9012','ux'), ('r-9012','a11y'), ('r-9012','perf'),
  ('r-9012','resilience'), ('r-9012','cog'), ('r-9012','mobile'),
  ('r-9011','a11y'), ('r-9011','cog'),
  ('r-9010','ux'),  ('r-9010','a11y'), ('r-9010','cog'), ('r-9010','mobile')
ON CONFLICT DO NOTHING;

INSERT INTO findings (id, run_id, title, severity, category, wcag, confidence, impact, agent, component, pin_x, pin_y, scene) VALUES
  ('F-114','r-9012','Primary CTA "Share" loses prominence beside three competing buttons','critical','usability',     NULL,    0.94,'Discoverability','UX Reviewer',  'PageHeader.tsx · L42',     88, 12,'survey-list'),
  ('F-115','r-9012','Status pills fail 4.5:1 contrast on white surface',                  'critical','accessibility','1.4.3', 0.99,'Accessibility',  'Accessibility','Pill.tsx · L88',           22, 44,'survey-list'),
  ('F-116','r-9012','Modal close button has no accessible label',                         'high',    'accessibility','4.1.2', 1.00,'Screen reader',  'Accessibility','Modal/Header.tsx · L21',   73, 18,'modal'),
  ('F-117','r-9012','Empty state offers no path forward',                                 'high',    'usability',     NULL,    0.88,'Activation',    'UX Reviewer',  'AudienceEmpty.tsx',        50, 60,'empty')
ON CONFLICT (id) DO NOTHING;

INSERT INTO run_scores (run_id, agent, title, score, sub, color, breakdown) VALUES
  ('r-9012','ux',         'Overall UX',       72, 'Composite signal',                    'var(--ux-accent)',             '[["Usability",78],["Accessibility",64],["Cognitive",81]]'::jsonb),
  ('r-9012','a11y',       'Accessibility',    64, 'WCAG 2.1 AA',                         '#F65633',                      '[["Contrast",58],["ARIA",72],["Keyboard",68]]'::jsonb),
  ('r-9012','perf',       'Performance',      71, 'Core Web Vitals',                     '#0EA5E9',                      '[["LCP",68],["INP",77],["CLS",69]]'::jsonb),
  ('r-9012','resilience', 'Resilience',       62, 'Empty · loading · error states',      'var(--ss-positive-500)',       '[["Empty states",75],["Loading",55],["Error",58]]'::jsonb),
  ('r-9012','cog',        'Cognitive load',   81, 'Density & hierarchy',                 '#7158F5',                      '[["Density",76],["Hierarchy",82],["Friction",85]]'::jsonb),
  ('r-9012','mobile',     'Mobile readiness', 86, 'Touch · responsive',                  'var(--ss-warning-500)',        '[["Touch targets",88],["Responsive",94],["Viewport",76]]'::jsonb)
ON CONFLICT DO NOTHING;

INSERT INTO trace_steps (run_id, seq, t_offset, agent, kind, text, sev) VALUES
  ('r-9012', 1, '00:00','system','init',   'Spawning Chromium · viewport 1440×900 · cookies cleared', NULL),
  ('r-9012', 2, '00:02','system','nav',    'Navigating to app.uxlens.com/builder/s-2241',             NULL),
  ('r-9012', 3, '00:04','a11y',  'scan',   'Running axe-core ruleset (WCAG 2.1 AA, 87 rules)',        NULL),
  ('r-9012', 4, '00:05','a11y',  'finding','Contrast violation on .pill[draft] — 1.62:1',             'critical'),
  ('r-9012', 5, '00:06','ux',    'observe','Counted 4 solid buttons in page header',                  'critical'),
  ('r-9012', 6, '00:24','system','done',   'Audit complete · 17 findings · 2 critical · 3 high',     NULL)
ON CONFLICT DO NOTHING;
