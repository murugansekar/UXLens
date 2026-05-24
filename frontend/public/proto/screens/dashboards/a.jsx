// Variant A — Triage list: left findings list, right reasoning panel.

const FindingsDashboardA = ({run, onOpenFinding, onBack, dark, variation, onVariationChange, onEditConfig, loading=false}) => {
  const [selectedId, setSelectedId] = React.useState(FINDINGS[0]?.id || null);
  const [sevFilter, setSevFilter] = React.useState(null);
  const [agentFilter, setAgentFilter] = React.useState(null);
  const [annoVariant, setAnnoVariant] = React.useState('pins');
  // Reset selectedId whenever findings change (e.g. user switched runs).
  React.useEffect(() => {
    if (!FINDINGS.find(f => f.id === selectedId)) setSelectedId(FINDINGS[0]?.id || null);
  }, [FINDINGS.length, FINDINGS[0]?.id]);
  const filtered = FINDINGS.filter(f =>
    (!sevFilter || f.severity===sevFilter) &&
    (!agentFilter || f.category===agentFilter)
  );
  const selected = FINDINGS.find(f=>f.id===selectedId) || FINDINGS[0] || null;
  const isBusy = run?.status === 'queued' || run?.status === 'running';

  return (
    <div style={{flex:1,display:'flex',flexDirection:'column',minHeight:0,overflow:'hidden'}}>
      <RunSummary run={run} onBack={onBack} variant="A" variation={variation} onVariationChange={onVariationChange} onEditConfig={onEditConfig}/>

      {/* Filter row */}
      <div style={{display:'flex',alignItems:'center',gap:10,padding:'10px 24px',background:'var(--ux-panel-bg)',borderBottom:'1px solid var(--ux-border)'}}>
        <span style={{fontSize:11,color:'var(--ux-fg-muted)'}}>Filter:</span>
        <SevFilterChips active={sevFilter} onChange={setSevFilter}/>
        <span style={{width:1,height:18,background:'var(--ux-border)'}}/>
        <AgentFilterChips active={agentFilter} onChange={setAgentFilter}/>
        <div style={{flex:1}}/>
        <span style={{fontSize:11.5,color:'var(--ux-fg-muted)'}}>{filtered.length} of {FINDINGS.length}</span>
      </div>

      {/* Analysis-in-progress banner — only while the audit is running */}
      {isBusy && <div style={{padding:'14px 24px 0'}}><AnalysisBanner/></div>}

      {/* Main 3-col layout */}
      <div style={{flex:1,display:'flex',minHeight:0,overflow:'hidden'}}>
        {/* Findings list */}
        <div style={{
          width:360,flexShrink:0,
          borderRight:'1px solid var(--ux-border)',
          background:'var(--ux-panel-bg)',
          overflow:'auto',
        }}>
          {(loading || isBusy)
            ? <div style={{padding:'10px 14px',display:'flex',flexDirection:'column',gap:10}}>
                {Array.from({length:5}).map((_,i)=><SkeletonFindingCard key={i}/>)}
              </div>
            : filtered.map(f=>(
                <FindingListItem key={f.id} f={f} selected={selectedId===f.id} onClick={()=>setSelectedId(f.id)}/>
              ))}
        </div>

        {/* Reasoning panel — now the main content area */}
        <div style={{
          flex:1,minWidth:0,
          background:'var(--ux-panel-bg)',
          overflow:'auto',
          display:'flex',flexDirection:'column',
        }}>
          {(loading || isBusy || !selected)
            ? <div style={{padding:'24px',display:'flex',flexDirection:'column',gap:14}}>
                <SkeletonBlock h={18} w="60%"/>
                <SkeletonBlock h={12} w="40%"/>
                <SkeletonBlock h={140} w="100%" radius={10}/>
                <SkeletonBlock h={10} w="90%"/>
                <SkeletonBlock h={10} w="80%"/>
              </div>
            : <FindingReasoningPanel f={selected} dark={dark} onOpenFinding={onOpenFinding}/>}
        </div>
      </div>
    </div>
  );
};
