// Variant C — Heatmap with drill-down sidebar.

const FindingsDashboardC = ({run, onOpenFinding, onBack, dark, variation, onVariationChange, onEditConfig, loading=false}) => {
  const [scene, setScene] = React.useState('survey-list');
  const [selectedId, setSelectedId] = React.useState(null);

  // When the run is image-based with an uploaded screenshot, all findings overlay
  // that single canvas; the prototype's "scenes" abstraction does not apply.
  const usingUpload = !!run?.subject_url;
  const sceneFindings = usingUpload ? FINDINGS : FINDINGS.filter(f=>f.pin?.scene===scene);
  const selected = FINDINGS.find(f=>f.id===selectedId);

  // Scene tabs derived from unique scenes (skipped when using an uploaded image).
  const scenes = usingUpload ? [] : [...new Set(FINDINGS.map(f=>f.pin?.scene).filter(Boolean))];
  const isBusy = run?.status === 'queued' || run?.status === 'running';

  return (
    <div style={{flex:1,display:'flex',flexDirection:'column',minHeight:0,overflow:'hidden'}}>
      <RunSummary run={run} onBack={onBack} variant="C" variation={variation} onVariationChange={onVariationChange} onEditConfig={onEditConfig}/>
      {isBusy && <div style={{padding:'14px 24px 0'}}><AnalysisBanner/></div>}
      <div style={{flex:1,display:'flex',minHeight:0,overflow:'hidden'}}>
        {/* Main heatmap area */}
        <div style={{flex:1,display:'flex',flexDirection:'column',minWidth:0,background:'var(--ux-app-bg)'}}
             className="ux-dotgrid">
          {/* Scene tabs (hidden when the run uses an uploaded screenshot — there's only one canvas). */}
          {!usingUpload && scenes.length > 0 && <div style={{padding:'14px 24px 8px',display:'flex',alignItems:'center',gap:8}}>
            <span style={{fontSize:10.5,fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase',color:'var(--ux-fg-muted)'}}>Scene:</span>
            <div style={{display:'flex',gap:4,padding:3,background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',borderRadius:8,flexWrap:'wrap'}}>
              {scenes.map(s=>{
                const n = FINDINGS.filter(f=>f.pin?.scene===s).length;
                return (
                  <button key={s} onClick={()=>setScene(s)} style={{
                    height:26,padding:'0 10px',borderRadius:5,cursor:'pointer',border:'none',
                    background: scene===s?'var(--ux-accent-tint)':'transparent',
                    color: scene===s?'var(--ux-accent-700)':'var(--ux-fg)',
                    fontWeight: scene===s?600:500,fontSize:11.5,fontFamily:'inherit',
                    display:'inline-flex',alignItems:'center',gap:5,
                  }}>
                    {s.replace('-',' ')}
                    <span style={{
                      fontSize:9.5,padding:'1px 5px',borderRadius:3,background:'var(--ux-panel-bg-alt)',color:'var(--ux-fg-muted)',
                    }}>{n}</span>
                  </button>
                );
              })}
            </div>
          </div>}
          <div style={{flex:1,minHeight:0,padding:'8px 24px 24px',position:'relative'}}>
            {(loading || isBusy)
              ? <div className="ux-shimmer" style={{position:'absolute',inset:'8px 24px 24px',borderRadius:12}}/>
              : <AnnotatedScreenshot
                  findings={FINDINGS}
                  scene={scene}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  variant="heatmap" dark={dark}
                  subjectUrl={run?.subject_url || null}
                  url={(run?.subject || '') + '/' + scene}/>}
          </div>
        </div>

        {/* Right: drill-down */}
        <div style={{
          width:360,flexShrink:0,background:'var(--ux-panel-bg)',
          borderLeft:'1px solid var(--ux-border)',display:'flex',flexDirection:'column',overflow:'auto',
        }}>
          <div style={{padding:'14px 18px',borderBottom:'1px solid var(--ux-border)'}}>
            <div style={{fontSize:10.5,fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase',color:'var(--ux-fg-muted)'}}>
              On this scene
            </div>
            <div style={{fontSize:15,fontWeight:700,color:'var(--ux-fg)',marginTop:2,letterSpacing:'-0.005em'}}>
              {sceneFindings.length} {sceneFindings.length===1?'finding':'findings'}
            </div>
          </div>
          <div style={{padding:'10px 12px',display:'flex',flexDirection:'column',gap:8}}>
            {(loading || isBusy)
              ? Array.from({length:4}).map((_,i)=><SkeletonFindingCard key={i}/>)
              : sceneFindings.map(f=>(
                  <FindingMiniCard key={f.id} f={f} selected={selectedId===f.id}
                    onClick={()=>setSelectedId(selectedId===f.id?null:f.id)}
                    onOpen={()=>onOpenFinding(f.id)}/>
                ))}
          </div>
          {/* Density legend */}
          <div style={{margin:'8px 18px 18px',padding:'10px 12px',background:'var(--ux-panel-bg-alt)',borderRadius:8,border:'1px solid var(--ux-border)'}}>
            <div style={{fontSize:10,fontWeight:600,letterSpacing:'0.06em',textTransform:'uppercase',color:'var(--ux-fg-muted)',marginBottom:6}}>Severity legend</div>
            {['critical','high','medium','low'].map(s=>(
              <div key={s} style={{display:'flex',alignItems:'center',gap:6,fontSize:11.5,padding:'3px 0'}}>
                <span style={{width:10,height:10,borderRadius:'50%',background:SEV[s].color}}/>
                <span style={{color:'var(--ux-fg)'}}>{SEV[s].label}</span>
                <div style={{flex:1}}/>
                <span style={{color:'var(--ux-fg-muted)',fontVariantNumeric:'tabular-nums'}}>{FINDINGS.filter(f=>f.severity===s).length}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
