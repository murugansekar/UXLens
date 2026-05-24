// Variant B — Scorecard + Kanban-by-severity.

const FindingsDashboardB = ({run, onOpenFinding, onBack, dark, variation, onVariationChange, onEditConfig, loading=false}) => {
  const [jiraOpen, setJiraOpen] = React.useState(false);
  const [scores, setScores] = React.useState(window.RUN_SCORES?.[run?.id] || []);
  const [scoresLoaded, setScoresLoaded] = React.useState(!!window.RUN_SCORES?.[run?.id]);
  const [reauditing, setReauditing] = React.useState(false);
  const [showDismissed, setShowDismissed] = React.useState(false);
  // Refetch findings (including/excluding dismissed) whenever the toggle flips.
  React.useEffect(() => {
    if (!run?.id || !window.api) return;
    let alive = true;
    window.api.listFindings(run.id, { includeDismissed: showDismissed }).then((rows) => {
      if (!alive) return;
      window.FINDINGS = (rows || []).map(window._adaptFinding || ((f)=>f));
      window.dispatchEvent(new CustomEvent('uxlens:findings-changed'));
    }).catch(()=>{});
    return () => { alive = false; };
  }, [showDismissed, run?.id]);
  // Reload scores when the run changes, and again whenever the audit finishes
  // (status: running → complete/failed). Force-refetch in the post-audit case
  // so we bypass the in-memory cache populated during the previous run.
  React.useEffect(() => {
    let alive = true;
    if (!run?.id) { setScores([]); setScoresLoaded(false); return; }
    // Show skeletons while an audit is in flight — scores aren't yet authoritative.
    if (run.status === 'queued' || run.status === 'running') {
      setScoresLoaded(false);
      return;
    }
    setScoresLoaded(false);
    // If the cache was invalidated by the polling effect (set to undefined on complete),
    // force a refetch; otherwise let the cache serve.
    const force = !window.RUN_SCORES?.[run.id];
    window.getRunScores(run.id, { force }).then((s) => {
      if (!alive) return;
      setScores(s);
      setScoresLoaded(true);
    });
    return () => { alive = false; };
  }, [run?.id, run?.status]);

  const triggerReaudit = async () => {
    if (!window.api || !run?.id || reauditing) return;
    setReauditing(true);
    try { await window.api.reaudit(run.id); }
    catch (e) { window.notify(`Re-audit failed: ${e.message}`); setReauditing(false); }
    // Don't reset reauditing on success — the run status will flip to 'running'
    // and the polling effect in app.jsx will refresh everything.
  };

  const canReaudit = (run?.type === 'image' && !!run?.subject_url) || (run?.type === 'url' && !!run?.subject);
  const isBusy = run?.status === 'queued' || run?.status === 'running';
  const grouped = {
    critical: FINDINGS.filter(f=>f.severity==='critical'),
    high:     FINDINGS.filter(f=>f.severity==='high'),
    medium:   FINDINGS.filter(f=>f.severity==='medium'),
    low:      FINDINGS.filter(f=>f.severity==='low'),
  };

  return (
    <div style={{flex:1,display:'flex',flexDirection:'column',minHeight:0,overflow:'hidden'}}>
      <div style={{flex:1,overflow:'auto'}}>
        <div style={{padding:'20px 24px'}}>

          {/* Analysis-in-progress banner — only while the audit is running */}
          {isBusy && <div style={{marginBottom:18}}><AnalysisBanner/></div>}

          {/* Score cards — fetched from /api/runs/:id/scores, filtered to the run's agents */}
          {(() => {
            // While the run's data is loading (e.g. user just switched runs), show skeleton cards.
            if (loading || !scoresLoaded) {
              const n = Math.max(1, Math.min(6, (run?.agents || []).length || 3));
              const cols = n <= 4 ? n : 3;
              return (
                <div style={{display:'grid',gridTemplateColumns:`repeat(${cols},1fr)`,gap:14,marginBottom:20}}>
                  {Array.from({length:n}).map((_,i) => <SkeletonScoreCard key={i}/>)}
                </div>
              );
            }
            const visible = scores.filter(c => !run?.agents || run.agents.includes(c.agent));
            if (visible.length) {
              const cols = visible.length <= 4 ? Math.max(1, visible.length) : 3;
              return (
                <div style={{display:'grid',gridTemplateColumns:`repeat(${cols},1fr)`,gap:14,marginBottom:20}}>
                  {visible.map(c => (
                    <ScoreCard key={c.agent} title={c.title} score={c.score} sub={c.sub} color={c.color} breakdown={c.breakdown}/>
                  ))}
                </div>
              );
            }
            // Scores still loading — render nothing to avoid a flash of the hint card.
            if (!scoresLoaded) return null;
            // Audit still running — banner above already says so; don't show "not yet generated".
            if (isBusy) return null;
            // Scores loaded but empty — show a hint card prompting a re-audit.
            return (
              <div style={{
                display:'flex',alignItems:'center',gap:14,marginBottom:20,
                padding:'14px 18px',borderRadius:12,
                background:'var(--ux-panel-bg)',border:'1px dashed var(--ux-border-strong)',
              }}>
                <span style={{
                  width:36,height:36,borderRadius:9,flexShrink:0,
                  background:'var(--ux-accent-tint)',color:'var(--ux-accent)',
                  display:'inline-flex',alignItems:'center',justifyContent:'center',
                }}>
                  <UxIcon name="bar-chart-2" style={{width:18,height:18}}/>
                </span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:600,color:'var(--ux-fg)',letterSpacing:'-0.005em'}}>Scorecards not yet generated</div>
                  <div style={{fontSize:12,color:'var(--ux-fg-muted)',marginTop:3,lineHeight:1.45}}>
                    {canReaudit
                      ? 'Re-run the audit to produce per-agent scores for this review.'
                      : 'This review has no target to audit. Edit the review to provide a URL or upload an image.'}
                  </div>
                </div>
                {canReaudit && (
                  <button onClick={triggerReaudit} disabled={isBusy || reauditing} style={{
                    height:34,padding:'0 14px',borderRadius:7,fontFamily:'inherit',
                    border:'none',background:'var(--ux-accent)',color:'#fff',
                    fontWeight:600,fontSize:12,
                    display:'inline-flex',alignItems:'center',gap:6,
                    cursor: (isBusy || reauditing) ? 'wait' : 'pointer',
                    opacity: (isBusy || reauditing) ? 0.7 : 1,
                  }}>
                    <UxIcon name={(isBusy || reauditing) ? 'loader-2' : 'sparkles'} style={{width:12,height:12}}/>
                    {isBusy ? 'Auditing…' : reauditing ? 'Starting…' : 'Re-run audit'}
                  </button>
                )}
              </div>
            );
          })()}

          {/* Kanban */}
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
            <h2 style={{fontSize:14,fontWeight:700,margin:0,color:'var(--ux-fg)'}}>By severity</h2>
            <div style={{flex:1}}/>
            <button onClick={()=>setShowDismissed(v=>!v)} title={showDismissed ? 'Hide dismissed findings' : 'Show dismissed findings'} style={{
              height:32,padding:'0 12px',borderRadius:7,fontFamily:'inherit',fontWeight:600,fontSize:12,
              border:'1px solid var(--ux-border)',
              background: showDismissed ? 'var(--ux-accent-tint)' : 'var(--ux-panel-bg)',
              color: showDismissed ? 'var(--ux-accent-700)' : 'var(--ux-fg)',
              cursor:'pointer',display:'inline-flex',alignItems:'center',gap:5,
            }}>
              <UxIcon name={showDismissed ? 'eye' : 'eye-off'} style={{width:12,height:12}}/>
              {showDismissed ? 'Hiding none' : 'Show dismissed'}
            </button>
            <button onClick={()=>setJiraOpen(true)} style={{
              height:32,padding:'0 12px',borderRadius:7,border:'none',cursor:'pointer',
              background:'var(--ux-accent)',color:'#fff',
              fontWeight:600,fontSize:12,fontFamily:'inherit',
              display:'inline-flex',alignItems:'center',gap:5,
              boxShadow:'0 2px 6px color-mix(in oklab, var(--ux-accent) 25%, transparent)',
            }}>
              <UxIcon name="external-link" style={{width:12,height:12}}/>
              Create tickets
            </button>
          </div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14}}>
            {(loading || isBusy)
              ? ['Critical','High','Medium','Low'].map(label => <SkeletonKanbanColumn key={label} label={label}/>)
              : Object.entries(grouped).map(([sev, list])=>(
                  <KanbanColumn key={sev} sev={sev} list={list} onOpen={onOpenFinding}/>
                ))}
          </div>
        </div>
      </div>
      <JiraModal open={jiraOpen} onClose={()=>setJiraOpen(false)}/>
    </div>
  );
};
