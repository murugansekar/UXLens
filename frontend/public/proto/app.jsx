// UXLens AI — main app. Routes between screens, owns Tweaks state.

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "theme": "light",
  "accent": "teal",
  "hero": "B"
}/*EDITMODE-END*/;

const ACCENTS = {
  teal:   { 500:'#00828D', 600:'#006B74', 700:'#00555C', 200:'#8ACCD2', 100:'#B8E1E5', 50:'#E6F5F6', tint:'rgba(0,130,141,0.10)' },
  indigo: { 500:'#7158F5', 600:'#5329D8', 700:'#4622B5', 200:'#D7D6FE', 100:'#EAE9FE', 50:'#F3F3FF', tint:'rgba(113,86,245,0.10)' },
  coral:  { 500:'#F65633', 600:'#D14729', 700:'#A9371E', 200:'#FFB4A1', 100:'#FDEDE8', 50:'#FFF6F3', tint:'rgba(246,86,51,0.10)' },
  amber:  { 500:'#F59E0B', 600:'#B47409', 700:'#92610E', 200:'#FCBD4F', 100:'#FEEAC7', 50:'#FFF6EF', tint:'rgba(245,158,11,0.12)' },
};

function applyTheme(t){
  const root = document.body;
  root.dataset.theme = t.theme;
  const a = ACCENTS[t.accent] || ACCENTS.teal;
  root.style.setProperty('--ux-accent',      a[500]);
  root.style.setProperty('--ux-accent-50',   a[50]);
  root.style.setProperty('--ux-accent-100',  a[100]);
  root.style.setProperty('--ux-accent-200',  a[200]);
  root.style.setProperty('--ux-accent-600',  a[600]);
  root.style.setProperty('--ux-accent-700',  a[700]);
  root.style.setProperty('--ux-accent-tint', a.tint);
}

const App = () => {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const dark = t.theme === 'dark';

  // Route state
  const [route, setRoute] = React.useState('findings');
  const [findingId, setFindingId] = React.useState('F-114');
  const [selectedRunId, setSelectedRunId] = React.useState(RUNS[0]?.id || null);
  const [editingRun, setEditingRun] = React.useState(null);  // truthy = NewReview is in edit mode
  const [helpOpen, setHelpOpen] = React.useState(false);
  const [runsVersion, setRunsVersion] = React.useState(0); // bump to force re-read of window.RUNS
  void runsVersion;
  const selectedRun = RUNS.find(r=>r.id===selectedRunId) || RUNS[0] || { id:null, name:'No reviews yet', when:'', subject:'', type:'url', agents:[] };

  // Refetch runs from the backend and select the newest. Used after creating a new review.
  const refreshRuns = async (preferId) => {
    if (!window.api) return;
    try {
      const list = await window.api.listRuns();
      if (Array.isArray(list)) {
        window.RUNS = list.map(window._adaptRun || ((r)=>r));
        window.HERO_RUN = window.RUNS[0];
        setRunsVersion((v) => v + 1);
        if (preferId) setSelectedRunId(preferId);
        else if (window.RUNS[0]) setSelectedRunId(window.RUNS[0].id);
      }
    } catch(e) { console.warn('refreshRuns failed', e.message); }
  };

  React.useEffect(()=>{ applyTheme(t); }, [t.theme, t.accent]);

  // Whenever the selected run changes, refetch findings + trace for it.
  // Eagerly clear the previous run's data so consumers can render a skeleton
  // instead of stale content from the prior run.
  const [runDataLoading, setRunDataLoading] = React.useState(false);
  React.useEffect(() => {
    if (!selectedRunId || !window.api) return;
    let alive = true;
    setRunDataLoading(true);
    // Clear stale data immediately so the dashboard shows a skeleton, not the
    // previous run's findings/trace.
    window.FINDINGS = [];
    window.TRACE_STEPS = [];
    window.dispatchEvent(new CustomEvent('uxlens:findings-changed'));
    Promise.all([
      window.api.listFindings(selectedRunId).catch(() => []),
      window.api.getTrace(selectedRunId).catch(() => []),
    ]).then(([findings, trace]) => {
      if (!alive) return;
      window.FINDINGS = (findings || []).map(window._adaptFinding || ((f)=>f));
      window.TRACE_STEPS = (trace || []).map(t => ({
        t: t.t_offset, agent: t.agent, kind: t.kind, text: t.text, sev: t.sev || undefined,
      }));
      setRunDataLoading(false);
      window.dispatchEvent(new CustomEvent('uxlens:findings-changed'));
    });
    return () => { alive = false; };
  }, [selectedRunId]);

  // Listen for ad-hoc findings/runs mutations from child screens and trigger a re-render.
  React.useEffect(() => {
    const bump = () => setRunsVersion((v) => v + 1);
    window.addEventListener('uxlens:findings-changed', bump);
    window.addEventListener('uxlens:runs-changed', bump);
    return () => {
      window.removeEventListener('uxlens:findings-changed', bump);
      window.removeEventListener('uxlens:runs-changed', bump);
    };
  }, []);

  // While the selected run is queued or running, poll its status every 2s.
  // When it flips to complete/failed, refresh findings + trace so the dashboard updates.
  React.useEffect(() => {
    const status = selectedRun?.status;
    if (!selectedRun?.id || (status !== 'queued' && status !== 'running')) return;
    let alive = true;
    let intervalId = null;
    const POLL_MS = 2000;
    const MAX_POLL_MS = 5 * 60 * 1000; // give up after 5 minutes
    const startedAt = Date.now();

    const stop = () => {
      alive = false;
      if (intervalId) { clearInterval(intervalId); intervalId = null; }
    };

    const tick = async () => {
      if (!alive || !window.api) return;
      if (Date.now() - startedAt > MAX_POLL_MS) {
        console.warn(`[poll] giving up on ${selectedRun.id} after ${MAX_POLL_MS/1000}s — still ${selectedRun.status}`);
        stop();
        return;
      }
      try {
        const fresh = await window.api.getRun(selectedRun.id);
        const adapted = (window._adaptRun || ((r)=>r))(fresh);
        // Splice updated run back into RUNS in place.
        window.RUNS = window.RUNS.map(r => r.id === adapted.id ? adapted : r);
        setRunsVersion((v) => v + 1);
        if (adapted.status === 'complete' || adapted.status === 'failed') {
          // Refresh findings + trace for this run.
          const [findings, trace] = await Promise.all([
            window.api.listFindings(adapted.id).catch(()=>[]),
            window.api.getTrace(adapted.id).catch(()=>[]),
          ]);
          window.FINDINGS = (findings || []).map(window._adaptFinding || ((f)=>f));
          window.TRACE_STEPS = (trace || []).map(t => ({
            t: t.t_offset, agent: t.agent, kind: t.kind, text: t.text, sev: t.sev || undefined,
          }));
          window.RUN_SCORES[adapted.id] = undefined; // force scores refetch
          setRunsVersion((v) => v + 1);
          stop();
        }
      } catch (e) { console.warn('poll failed', e.message); }
    };

    intervalId = setInterval(tick, POLL_MS);
    tick();
    return stop;
  }, [selectedRun?.id, selectedRun?.status]);

  // Navigation handlers
  const go = (r) => setRoute(r);
  const onOpenFinding = (id) => { setFindingId(id); setRoute('finding'); };
  const onSelectRun = (id) => { setSelectedRunId(id); setRoute('findings'); };
  const onNewReview = () => { setEditingRun(null); setRoute('new'); };
  const onEditConfig = () => { setEditingRun(selectedRun); setRoute('new'); };
  const onSettingsOpen = () => setRoute('settings');

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = React.useState(null); // run object pending delete
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState(null);
  const onDeleteRun = () => { setDeleteError(null); setDeleteTarget(selectedRun); };
  const confirmDelete = async () => {
    if (!deleteTarget?.id || !window.api) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await window.api.deleteRun(deleteTarget.id);
      const nextRuns = window.RUNS.filter(r => r.id !== deleteTarget.id);
      window.RUNS = nextRuns;
      window.HERO_RUN = nextRuns[0] || null;
      setDeleteTarget(null);
      setSelectedRunId(nextRuns[0]?.id || null);
      setRoute('findings');
      setRunsVersion(v => v + 1);
      if (window.notify) window.notify('Review deleted', 'success');
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  };

  // Topbar config per route
  const topbarMap = {
    new:      { title:'New review',     subtitle:'Point UXLens at a URL or upload an image' },
    findings: { title:selectedRun.name, subtitle:'Updated ' + selectedRun.when },
    finding:  { title:'Finding · '+findingId, subtitle:null, breadcrumb:[selectedRun.name, 'Findings'] },
    mobile:   { title:'Mobile preview', subtitle:'How UXLens looks on your phone' },
    settings: { title:'Settings',       subtitle:'Configure Jira & Bitbucket integrations' },
  };
  const top = topbarMap[route];

  return (
    <>
      <UXSidebar
        active={route==='finding' ? 'findings' : route}
        onNav={go}
        selectedRunId={selectedRunId}
        onSelectRun={onSelectRun}
        onNewReview={onNewReview}
        onHelpOpen={()=>setHelpOpen(true)}
        onSettingsOpen={onSettingsOpen}
        dark={dark}/>
      <div style={{flex:1,display:'flex',flexDirection:'column',minWidth:0,background:'var(--ux-app-bg)',transition:'background .15s'}}>
        <UXTopbar {...top} dark={dark} showNewReview={false}
          isMobileView={route==='mobile'}
          onMobilePreview={()=>go(route==='mobile' ? 'findings' : 'mobile')}
          onEditConfig={route==='findings' && selectedRun?.id ? onEditConfig : null}
          onDeleteRun={route==='findings' && selectedRun?.id ? onDeleteRun : null}/>
        {route==='new'      && <NewReview   onStart={async (created)=>{
          setEditingRun(null);
          await refreshRuns(created?.id);
          go('findings');
        }} onCancel={()=>{setEditingRun(null);go('findings')}} editing={!!editingRun} run={editingRun}/>}
        {route==='findings' && (RUNS.length === 0
          ? <EmptyRunsState onNewReview={onNewReview}/>
          : <FindingsDashboard run={selectedRun} variation={t.hero} onVariationChange={(v)=>setTweak('hero', v)} onOpenFinding={onOpenFinding} onEditConfig={onEditConfig} onBack={()=>go('findings')} dark={dark} loading={runDataLoading}/>
        )}
        {route==='finding'  && <FindingDetail findingId={findingId} onBack={()=>go('findings')} dark={dark}/>}
        {route==='mobile'   && <MobileView  dark={dark} run={selectedRun}/>}
        {route==='settings' && <Settings    onBack={()=>go('findings')}/>}
      </div>

      {/* Tweaks panel */}
      <TweaksPanel title="UXLens tweaks">
        <TweakSection label="Findings dashboard layout"/>
        <TweakRadio label="Variation" value={t.hero}
          options={[
            {value:'B', label:'Cards'},
            {value:'A', label:'Triage'},
            {value:'C', label:'Heatmap'},
          ]}
          onChange={(v)=>{ setTweak('hero', v); if(route!=='findings') setRoute('findings'); }}/>

        <TweakSection label="Theme"/>
        <TweakRadio label="Mode" value={t.theme}
          options={[{value:'light',label:'Light'},{value:'dark',label:'Dark'}]}
          onChange={(v)=>setTweak('theme', v)}/>
        <div className="twk-row">
          <div className="twk-lbl"><span>Accent</span>
            <span className="twk-val" style={{textTransform:'capitalize'}}>{t.accent}</span>
          </div>
          <AccentSwatches value={t.accent} onChange={(name)=>setTweak('accent', name)}/>
        </div>
      </TweaksPanel>

      <NotifyHost/>
      <HelpDrawer open={helpOpen} onClose={()=>setHelpOpen(false)}/>
      <DeleteRunModal
        run={deleteTarget}
        busy={deleting}
        error={deleteError}
        onCancel={()=>{ if(!deleting){ setDeleteTarget(null); setDeleteError(null); } }}
        onConfirm={confirmDelete}/>
    </>
  );
};

const AccentSwatches = ({value, onChange}) => {
  return (
    <div className="twk-chips" role="radiogroup">
      {Object.entries(ACCENTS).map(([name, a])=>{
        const on = value===name;
        return (
          <button key={name} type="button" className="twk-chip" role="radio" aria-checked={on} data-on={on?'1':'0'}
            style={{background:a[500]}} onClick={()=>onChange(name)}
            aria-label={name}>
            <span>
              <i style={{background:a[700]}}/>
              <i style={{background:a[200]}}/>
            </span>
            {on && (
              <svg viewBox="0 0 14 14" aria-hidden="true">
                <path d="M3 7.2 5.8 10 11 4.2" fill="none" strokeWidth="2.2"
                      strokeLinecap="round" strokeLinejoin="round" stroke="#fff"/>
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
};

// Wait for backend bootstrap before first render — falls back to mocks on failure.
(async () => {
  if (typeof window.bootstrapData === 'function') {
    await window.bootstrapData();
  }
  ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
})();

// ─────────────────────────────────────────────────────────────────────
// Help drawer — opens from the sidebar "Help & docs" item. Explains how
// a review is run end-to-end.
// ─────────────────────────────────────────────────────────────────────
const HelpDrawer = ({open, onClose}) => {
  if (!open) return null;
  const steps = [
    {step:'01', text:'Spawn Chromium session',                              icon:'monitor'},
    {step:'02', text:'Navigate the configured URL or load uploaded image',  icon:'globe'},
    {step:'03', text:'Run the selected agents in parallel',                 icon:'cpu'},
    {step:'04', text:'Consolidate findings · score · generate test cases',  icon:'list-checks'},
    {step:'05', text:'Stream results to your inbox + Slack channel',        icon:'send'},
  ];
  return (
    <div onClick={onClose} style={{
      position:'fixed',inset:0,zIndex:9500,background:'rgba(15,23,42,0.45)',
      backdropFilter:'blur(4px)',display:'flex',justifyContent:'flex-end',
      animation:'pinPop .18s cubic-bezier(.34,1.56,.64,1) backwards',
    }}>
      <div onClick={(e)=>e.stopPropagation()} style={{
        width:'min(420px,100%)',height:'100%',
        background:'var(--ux-panel-bg)',borderLeft:'1px solid var(--ux-border)',
        boxShadow:'-12px 0 40px rgba(0,0,0,0.20)',
        display:'flex',flexDirection:'column',
      }}>
        <div style={{padding:'18px 22px 14px',borderBottom:'1px solid var(--ux-border)',display:'flex',alignItems:'flex-start',gap:12}}>
          <span style={{
            width:34,height:34,borderRadius:8,flexShrink:0,
            background:'var(--ux-accent-tint)',color:'var(--ux-accent)',
            display:'inline-flex',alignItems:'center',justifyContent:'center',
          }}><UxIcon name="life-buoy" size={16}/></span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:16,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.005em'}}>How UXLens AI works</div>
            <div style={{fontSize:12,color:'var(--ux-fg-muted)',marginTop:2,lineHeight:1.45}}>What happens between clicking <b>Start review</b> and seeing findings on the dashboard.</div>
          </div>
          <button onClick={onClose} aria-label="Close" className="ux-icon-btn" style={{
            appearance:'none',border:'none',background:'transparent',color:'var(--ux-fg-muted)',
            padding:4,borderRadius:5,cursor:'pointer',display:'inline-flex',
          }}>
            <UxIcon name="x" size={16}/>
          </button>
        </div>

        <div style={{flex:1,overflowY:'auto',padding:'14px 18px'}}>
          <div style={{fontSize:10.5,fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase',color:'var(--ux-fg-muted)',marginBottom:8}}>What the AI will do</div>
          <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:18}}>
            {steps.map(s => (
              <div key={s.step} style={{
                display:'flex',alignItems:'flex-start',gap:10,padding:'10px 12px',
                background:'var(--ux-panel-bg-alt)',border:'1px solid var(--ux-border)',borderRadius:8,
              }}>
                <span style={{
                  fontFamily:'ui-monospace, SF Mono, monospace',fontSize:10,color:'var(--ux-fg-subtle)',
                  width:24,paddingTop:1,
                }}>{s.step}</span>
                <UxIcon name={s.icon} style={{width:14,height:14,color:'var(--ux-accent)',marginTop:2}}/>
                <span style={{flex:1,fontSize:12.5,color:'var(--ux-fg)',lineHeight:1.45}}>{s.text}</span>
              </div>
            ))}
          </div>

          <div style={{
            padding:'12px 14px',borderRadius:8,
            background:'rgba(113,86,245,0.10)',
            border:'1px solid rgba(113,86,245,0.25)',
            fontSize:12,color:'var(--ux-fg)',lineHeight:1.5,display:'flex',gap:10,
          }}>
            <UxIcon name="sparkles" style={{width:14,height:14,color:'#7158F5',flexShrink:0,marginTop:2}}/>
            <div>
              <b>Tip:</b> Running all six agents catches ≈42% more findings than a single-agent scope, but takes 3× longer. For pre-release confidence, Accessibility + Resilience + Performance is the sweet spot.
            </div>
          </div>

          <div style={{fontSize:10.5,fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase',color:'var(--ux-fg-muted)',margin:'22px 0 8px'}}>Resources</div>
          <div style={{display:'flex',flexDirection:'column',gap:6}}>
            {[
              {label:'Agent reference — what each agent checks', icon:'book-open'},
              {label:'Severity & confidence scoring',             icon:'gauge'},
              {label:'Jira & Slack integration setup',            icon:'plug'},
              {label:'Release notes',                             icon:'tag'},
            ].map(r => (
              <a key={r.label} href="#" onClick={(e)=>e.preventDefault()} style={{
                display:'flex',alignItems:'center',gap:9,padding:'8px 10px',borderRadius:7,
                fontSize:12.5,color:'var(--ux-fg)',textDecoration:'none',
                background:'transparent',transition:'background .12s',
              }}
                onMouseEnter={(e)=>e.currentTarget.style.background='var(--ux-panel-bg-alt)'}
                onMouseLeave={(e)=>e.currentTarget.style.background='transparent'}>
                <UxIcon name={r.icon} style={{width:13,height:13,color:'var(--ux-fg-muted)'}}/>
                <span style={{flex:1}}>{r.label}</span>
                <UxIcon name="external-link" style={{width:11,height:11,color:'var(--ux-fg-muted)'}}/>
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────
// DeleteRunModal — destructive confirmation for "Delete review".
// Click backdrop / Escape / Cancel = dismiss (unless busy).
// ─────────────────────────────────────────────────────────────────────
const DeleteRunModal = ({run, busy, error, onCancel, onConfirm}) => {
  React.useEffect(() => {
    if (!run) return;
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [run, busy, onCancel]);

  if (!run) return null;

  return (
    <div onClick={()=>{ if(!busy) onCancel(); }} style={{
      position:'fixed',inset:0,zIndex:9700,
      background:'rgba(15,23,42,0.55)',backdropFilter:'blur(4px)',
      display:'flex',alignItems:'center',justifyContent:'center',
      animation:'pinPop .18s cubic-bezier(.34,1.56,.64,1) backwards',
    }}>
      <div onClick={(e)=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="del-run-title" style={{
        width:'min(420px, 92%)',
        background:'var(--ux-panel-bg)',borderRadius:12,
        border:'1px solid var(--ux-border)',boxShadow:'var(--ux-shadow-lg)',
        overflow:'hidden',
      }}>
        <div style={{padding:'18px 22px 14px',display:'flex',gap:12,alignItems:'flex-start'}}>
          <span style={{
            width:36,height:36,borderRadius:8,flexShrink:0,
            background:'color-mix(in oklab, var(--ux-sev-critical) 14%, transparent)',
            color:'var(--ux-sev-critical)',
            display:'inline-flex',alignItems:'center',justifyContent:'center',
          }}>
            <UxIcon name="alert-triangle" style={{width:18,height:18}}/>
          </span>
          <div style={{flex:1,minWidth:0}}>
            <div id="del-run-title" style={{fontSize:15,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.005em'}}>Delete this review?</div>
            <div style={{fontSize:12.5,color:'var(--ux-fg-muted)',marginTop:4,lineHeight:1.45}}>
              <b style={{color:'var(--ux-fg)'}}>{run.name}</b> and all its findings, trace steps, scores, and uploaded screenshot will be permanently removed. This can't be undone.
            </div>
          </div>
        </div>

        {error && (
          <div style={{margin:'0 22px 12px',padding:'8px 10px',borderRadius:6,
            background:'color-mix(in oklab, var(--ux-sev-critical) 10%, transparent)',
            color:'var(--ux-sev-critical)',fontSize:12}}>
            {error}
          </div>
        )}

        <div style={{
          padding:'12px 18px',borderTop:'1px solid var(--ux-border)',
          background:'var(--ux-panel-bg-alt)',
          display:'flex',gap:8,justifyContent:'flex-end',
        }}>
          <button onClick={onCancel} disabled={busy} style={{
            height:34,padding:'0 14px',borderRadius:7,fontFamily:'inherit',fontWeight:600,fontSize:12,
            border:'1px solid var(--ux-border)',background:'var(--ux-panel-bg)',color:'var(--ux-fg)',
            cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.6 : 1,
          }}>Cancel</button>
          <button onClick={onConfirm} disabled={busy} style={{
            height:34,padding:'0 14px',borderRadius:7,fontFamily:'inherit',fontWeight:700,fontSize:12,
            border:'none',background:'var(--ux-sev-critical)',color:'#fff',
            cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.7 : 1,
            display:'inline-flex',alignItems:'center',gap:6,
          }}>
            <UxIcon name={busy ? 'loader-2' : 'trash-2'} style={{width:12,height:12}}/>
            {busy ? 'Deleting…' : 'Delete review'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────
// EmptyRunsState — first-run experience when the workspace has 0 reviews.
// ─────────────────────────────────────────────────────────────────────
const EmptyRunsState = ({onNewReview}) => (
  <div style={{
    flex:1,display:'flex',alignItems:'center',justifyContent:'center',
    background:'var(--ux-app-bg)',padding:'40px 32px',
  }} className="ux-dotgrid">
    <div style={{
      maxWidth:480,textAlign:'center',
      background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',
      borderRadius:14,padding:'40px 32px',boxShadow:'var(--ux-shadow-md)',
    }}>
      <div style={{
        width:56,height:56,borderRadius:14,margin:'0 auto 16px',
        background:'linear-gradient(135deg, var(--ux-accent), #7158F5)',
        display:'inline-flex',alignItems:'center',justifyContent:'center',color:'#fff',
      }}>
        <UxIcon name="search" style={{width:26,height:26,strokeWidth:2}}/>
      </div>
      <div style={{fontSize:20,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.01em'}}>Run your first review</div>
      <div style={{fontSize:13,color:'var(--ux-fg-muted)',marginTop:8,lineHeight:1.5}}>
        Point UXLens at a URL or upload a screenshot. The audit returns severity-ranked findings with pin coordinates, suggested fixes, and Jira-ready test cases — usually in under a minute.
      </div>
      <button onClick={onNewReview} style={{
        marginTop:22,height:42,padding:'0 22px',borderRadius:10,border:'none',cursor:'pointer',
        background:'var(--ux-accent)',color:'#fff',fontWeight:700,fontSize:13.5,fontFamily:'inherit',
        display:'inline-flex',alignItems:'center',gap:8,
        boxShadow:'0 4px 14px color-mix(in oklab, var(--ux-accent) 35%, transparent)',
      }}>
        <UxIcon name="sparkles" style={{width:14,height:14}}/>
        Start your first review
      </button>
    </div>
  </div>
);
