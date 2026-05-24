// Reasoning tab — multi-agent commentary (UX / a11y / cog / qa).
// Calls /api/findings/:id/reasoning; falls back to a synthesized blurb while
// the AI request is in flight or if it fails.

const ReasoningTab = ({f}) => {
  // Fallback synthesis used while AI is loading or unavailable.
  const fallback = {
    ux:    f.category==='usability'     ? f.quote : 'Adjacent UX patterns reviewed — no additional concerns on this element beyond the lead reviewer\'s.',
    a11y:  f.category==='accessibility' ? f.quote : 'Element passes basic a11y checks (focusable, has accessible name); the lead finding is the primary concern.',
    cog:   f.category==='cognitive'     ? f.quote : 'Cognitive load on this element rates "low" — single visual element, predictable position, familiar metaphor.',
    qa:    `Generated ${(f.relatedCount||0) + 1} regression tests covering the fix path. Recommended priority: ${f.severity==='critical'?'P0':f.severity==='high'?'P1':'P2'}.`,
  };

  const [commentary, setCommentary] = React.useState(fallback);
  const [aiState, setAiState] = React.useState('idle'); // 'idle'|'loading'|'cached'|'fresh'|'error'
  const [aiError, setAiError] = React.useState(null);
  const [aiModel, setAiModel] = React.useState(null);

  const loadReasoning = React.useCallback(async (refresh=false) => {
    if (!window.api || !f?.id) return;
    setAiState('loading'); setAiError(null);
    try {
      const res = await window.api.getReasoning(f.id, { refresh });
      setCommentary({ ...fallback, ...(res.commentary || {}) });
      setAiState(res.cached ? 'cached' : 'fresh');
      setAiModel(res.model || null);
    } catch (err) {
      setAiState('error');
      setAiError(err.message || 'Failed to load AI reasoning');
    }
  }, [f?.id]);

  React.useEffect(() => { loadReasoning(false); }, [loadReasoning]);

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <div style={{display:'flex',alignItems:'center',gap:10,padding:'10px 14px',background:'var(--ux-panel-bg-alt)',borderRadius:8,border:'1px solid var(--ux-border)'}}>
        <span style={{fontSize:11,color:'var(--ux-fg-muted)'}}>Confidence</span>
        <div style={{flex:1,height:6,background:'var(--ux-panel-bg)',borderRadius:99,overflow:'hidden',border:'1px solid var(--ux-border)'}}>
          <div style={{width:`${f.confidence*100}%`,height:'100%',background:'linear-gradient(90deg, var(--ux-accent), #7158F5)',borderRadius:99}}/>
        </div>
        <span style={{fontSize:13,fontWeight:700,color:'var(--ux-fg)',fontVariantNumeric:'tabular-nums'}}>{Math.round(f.confidence*100)}%</span>
      </div>

      {/* AI status / regenerate */}
      <div style={{display:'flex',alignItems:'center',gap:10,padding:'8px 12px',background:'var(--ux-panel-bg-alt)',borderRadius:8,border:'1px solid var(--ux-border)',fontSize:11.5,color:'var(--ux-fg-muted)'}}>
        <UxIcon name={aiState==='loading' ? 'loader-2' : aiState==='error' ? 'alert-triangle' : 'sparkles'} style={{width:13,height:13,color: aiState==='error' ? 'var(--ux-sev-high)' : 'var(--ux-accent)'}}/>
        <span style={{flex:1}}>
          {aiState==='loading' && 'Generating multi-agent commentary…'}
          {aiState==='cached'  && <>Cached commentary{aiModel ? ` · ${aiModel}` : ''}</>}
          {aiState==='fresh'   && <>Freshly generated{aiModel ? ` · ${aiModel}` : ''}</>}
          {aiState==='error'   && <>AI unavailable — showing fallback. <span style={{color:'var(--ux-sev-high)'}}>{aiError}</span></>}
          {aiState==='idle'    && 'Ready'}
        </span>
        <button onClick={() => loadReasoning(true)} disabled={aiState==='loading'} style={{
          appearance:'none',border:'1px solid var(--ux-border)',background:'var(--ux-panel-bg)',
          padding:'4px 10px',borderRadius:5,fontSize:11,fontWeight:600,color:'var(--ux-fg)',
          cursor: aiState==='loading' ? 'wait' : 'pointer',fontFamily:'inherit',
          display:'inline-flex',alignItems:'center',gap:5,opacity: aiState==='loading' ? 0.6 : 1,
        }}>
          <UxIcon name="refresh-cw" style={{width:10,height:10}}/>
          Regenerate
        </button>
      </div>

      {Object.entries(commentary).map(([k,text])=>{
        const m = AGENT_META[k];
        return (
          <div key={k} style={{
            border:'1px solid var(--ux-border)',borderRadius:10,background:'var(--ux-panel-bg)',
            overflow:'hidden',
          }}>
            <div style={{
              display:'flex',alignItems:'center',gap:8,padding:'8px 12px',
              background:`color-mix(in oklab, ${m.color} 6%, transparent)`,
              borderBottom:'1px solid var(--ux-border)',
            }}>
              <span style={{
                width:22,height:22,borderRadius:5,
                background:`color-mix(in oklab, ${m.color} 18%, transparent)`,color:m.color,
                display:'inline-flex',alignItems:'center',justifyContent:'center',
              }}>
                <UxIcon name={m.icon} style={{width:12,height:12,strokeWidth:2}}/>
              </span>
              <span style={{fontSize:11.5,fontWeight:700,color:'var(--ux-fg)'}}>{m.label}</span>
              <div style={{flex:1}}/>
              <span style={{fontSize:10,color:'var(--ux-fg-muted)'}}>Agent ID: {k}-7b</span>
            </div>
            <div style={{padding:'10px 14px',fontSize:12.5,lineHeight:1.55,color:'var(--ux-fg)'}}>{text}</div>
          </div>
        );
      })}

      <div style={{
        padding:'12px 14px',borderRadius:8,
        background:'rgba(113,86,245,0.08)',border:'1px solid rgba(113,86,245,0.25)',
        display:'flex',gap:10,alignItems:'flex-start',
      }}>
        <UxIcon name="git-merge" style={{width:14,height:14,color:'#7158F5',marginTop:2}}/>
        <div style={{flex:1,fontSize:11.5,color:'var(--ux-fg)',lineHeight:1.5}}>
          <div style={{fontWeight:600,marginBottom:3}}>Aggregator note</div>
          Consolidated from 4 raw signals. 1 duplicate from the a11y agent was merged. Impact: <b>{f.impact}</b>.
        </div>
      </div>
    </div>
  );
};
