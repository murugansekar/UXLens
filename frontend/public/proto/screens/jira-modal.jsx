// Jira bulk-create modal — pick which findings get tickets so we don't
// blast the API with all of them at once.

const JiraModal = ({open, onClose}) => {
  const [selected, setSelected] = React.useState(()=>new Set(FINDINGS.filter(f=>f.severity==='critical'||f.severity==='high').map(f=>f.id)));
  const [sevFilter, setSevFilter] = React.useState(null);
  const [creating, setCreating] = React.useState(false);
  if (!open) return null;

  const visible = FINDINGS.filter(f=> !sevFilter || f.severity===sevFilter);
  const allVisibleSelected = visible.length>0 && visible.every(f=>selected.has(f.id));
  const someVisibleSelected = visible.some(f=>selected.has(f.id));
  const toggle = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };
  const toggleAllVisible = () => {
    const next = new Set(selected);
    if (allVisibleSelected) visible.forEach(f=>next.delete(f.id));
    else visible.forEach(f=>next.add(f.id));
    setSelected(next);
  };
  const create = async () => {
    const ids = [...selected];
    if (!ids.length || !window.api) return;
    setCreating(true);
    let created = 0, alreadyLinked = 0, failed = 0;
    let firstUrl = null;
    for (const id of ids) {
      try {
        const r = await window.api.sendToJira(id);
        if (r.alreadyLinked) alreadyLinked++;
        else created++;
        if (!firstUrl) firstUrl = r.external_url;
      } catch (e) {
        failed++;
        if (failed === 1) window.notify(e.message);
      }
    }
    setCreating(false);
    const parts = [];
    if (created) parts.push(`${created} created`);
    if (alreadyLinked) parts.push(`${alreadyLinked} already linked`);
    if (failed) parts.push(`${failed} failed`);
    window.notify(`Jira · ${parts.join(' · ')}`, failed ? undefined : 'success');
    onClose();
  };

  return (
    <div onClick={onClose} style={{
      position:'fixed',inset:0,zIndex:9000,background:'rgba(15,23,42,0.55)',
      backdropFilter:'blur(4px)',display:'flex',alignItems:'center',justifyContent:'center',padding:24,
      animation:'pinPop .15s cubic-bezier(.34,1.56,.64,1) backwards',
    }}>
      <div onClick={(e)=>e.stopPropagation()} style={{
        width:'min(560px, 100%)', maxHeight:'min(80vh, 720px)',
        background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',
        borderRadius:14,boxShadow:'0 30px 80px rgba(0,0,0,0.3)',
        display:'flex',flexDirection:'column',overflow:'hidden',
      }}>
        {/* Header */}
        <div style={{padding:'18px 22px 12px',borderBottom:'1px solid var(--ux-border)'}}>
          <div style={{display:'flex',alignItems:'flex-start',gap:12}}>
            <span style={{
              width:34,height:34,borderRadius:8,flexShrink:0,
              background:'rgba(113,86,245,0.15)',color:'#7158F5',
              display:'inline-flex',alignItems:'center',justifyContent:'center',
            }}>
              <UxIcon name="external-link" size={16}/>
            </span>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:16,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.005em'}}>Send findings to Jira</div>
              <div style={{fontSize:12,color:'var(--ux-fg-muted)',marginTop:2,lineHeight:1.45}}>
                Pick which findings should become tickets. Submission is throttled to stay under Jira's rate limit.
              </div>
            </div>
            <button onClick={onClose} aria-label="Close" className="ux-icon-btn" style={{
              appearance:'none',border:'none',background:'transparent',color:'var(--ux-fg-muted)',
              padding:4,borderRadius:5,cursor:'pointer',display:'inline-flex',
            }}>
              <UxIcon name="x" size={16}/>
            </button>
          </div>
          {/* Severity filter chips */}
          <div style={{display:'flex',gap:5,marginTop:14}}>
            {['all','critical','high','medium','low'].map(s=>{
              const on = s==='all' ? !sevFilter : sevFilter===s;
              const tok = s==='all' ? null : SEV[s];
              const count = s==='all' ? FINDINGS.length : FINDINGS.filter(f=>f.severity===s).length;
              return (
                <button key={s} onClick={()=>setSevFilter(s==='all'?null:s)} style={{
                  height:24,padding:'0 9px',borderRadius:99,cursor:'pointer',
                  border: on ? `1.5px solid ${tok?.color||'var(--ux-fg)'}` : '1px solid var(--ux-border)',
                  background: on && tok ? tok.bg : (on ? 'color-mix(in oklab, var(--ux-fg) 8%, transparent)' : 'var(--ux-panel-bg)'),
                  color: on && tok ? tok.color : 'var(--ux-fg)',
                  fontWeight: on?700:500,fontSize:11,fontFamily:'inherit',
                  display:'inline-flex',alignItems:'center',gap:5,
                }}>
                  {tok && <span style={{width:6,height:6,borderRadius:'50%',background:tok.color}}/>}
                  {s==='all' ? 'All' : tok.label}
                  <span style={{opacity:.5,fontVariantNumeric:'tabular-nums'}}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Select-all bar */}
        <div style={{
          padding:'8px 22px',display:'flex',alignItems:'center',gap:10,
          background:'var(--ux-panel-bg-alt)',borderBottom:'1px solid var(--ux-border)',
        }}>
          <label style={{display:'inline-flex',alignItems:'center',gap:8,cursor:'pointer',userSelect:'none'}}>
            <span style={{
              width:18,height:18,borderRadius:4,border:'1.5px solid var(--ux-border-strong)',
              background: allVisibleSelected ? 'var(--ux-accent)' : (someVisibleSelected ? 'var(--ux-accent)' : 'var(--ux-panel-bg)'),
              borderColor: (allVisibleSelected||someVisibleSelected) ? 'var(--ux-accent)' : 'var(--ux-border-strong)',
              display:'inline-flex',alignItems:'center',justifyContent:'center',
            }}
              onClick={toggleAllVisible}>
              {allVisibleSelected ? (
                <UxIcon name="check" size={11} color="#fff" stroke={3}/>
              ) : someVisibleSelected ? (
                <span style={{width:10,height:2,background:'#fff',borderRadius:1}}/>
              ) : null}
            </span>
            <span style={{fontSize:12,fontWeight:600,color:'var(--ux-fg)'}}>
              {allVisibleSelected ? 'All selected' : someVisibleSelected ? 'Some selected' : 'Select all'}
            </span>
          </label>
          <div style={{flex:1}}/>
          <span style={{fontSize:11.5,color:'var(--ux-fg-muted)',fontVariantNumeric:'tabular-nums'}}>
            <b style={{color:'var(--ux-fg)'}}>{selected.size}</b> of {FINDINGS.length} findings
          </span>
        </div>

        {/* List */}
        <div style={{flex:1,overflowY:'auto',padding:'4px 14px 6px'}}>
          {visible.map(f=>{
            const on = selected.has(f.id);
            const tok = SEV[f.severity];
            return (
              <label key={f.id} style={{
                display:'flex',alignItems:'flex-start',gap:10,padding:'10px 8px',borderRadius:7,
                cursor:'pointer',userSelect:'none',
                background: on ? 'var(--ux-accent-tint)' : 'transparent',
              }}
                onMouseEnter={(e)=>{if(!on) e.currentTarget.style.background='color-mix(in oklab, var(--ux-fg) 4%, transparent)'}}
                onMouseLeave={(e)=>{if(!on) e.currentTarget.style.background='transparent'}}>
                {/* Checkbox */}
                <span style={{
                  width:18,height:18,borderRadius:4,flexShrink:0,marginTop:1,
                  border:'1.5px solid var(--ux-border-strong)',
                  background: on ? 'var(--ux-accent)' : 'var(--ux-panel-bg)',
                  borderColor: on ? 'var(--ux-accent)' : 'var(--ux-border-strong)',
                  display:'inline-flex',alignItems:'center',justifyContent:'center',
                }}
                  onClick={(e)=>{e.preventDefault();toggle(f.id)}}>
                  {on && <UxIcon name="check" size={11} color="#fff" stroke={3}/>}
                </span>
                {/* Severity bar */}
                <span style={{width:3,alignSelf:'stretch',background:tok.color,borderRadius:2,marginTop:2,marginBottom:2,flexShrink:0}}/>
                <div style={{flex:1,minWidth:0}} onClick={()=>toggle(f.id)}>
                  <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:2}}>
                    <span style={{
                      fontSize:9.5,fontWeight:700,padding:'1px 6px',borderRadius:3,
                      background:tok.bg,color:tok.color,letterSpacing:'0.04em',textTransform:'uppercase',
                    }}>{tok.label}</span>
                    <span style={{fontSize:10,fontFamily:'ui-monospace, SF Mono, monospace',color:'var(--ux-fg-subtle)'}}>{f.id}</span>
                  </div>
                  <div style={{fontSize:12.5,fontWeight:600,color:'var(--ux-fg)',lineHeight:1.35}}>{f.title}</div>
                </div>
              </label>
            );
          })}
        </div>

        {/* Footer */}
        <div style={{
          padding:'12px 22px',borderTop:'1px solid var(--ux-border)',
          display:'flex',alignItems:'center',gap:10,
        }}>
          <span style={{fontSize:11,color:'var(--ux-fg-muted)',display:'inline-flex',alignItems:'center',gap:5}}>
            <UxIcon name="info" size={11}/>
            Throttled at 5 tickets/sec
          </span>
          <div style={{flex:1}}/>
          <button onClick={onClose} style={{
            height:34,padding:'0 14px',borderRadius:7,border:'1px solid var(--ux-border)',
            background:'var(--ux-panel-bg)',color:'var(--ux-fg)',
            fontWeight:600,fontSize:12.5,fontFamily:'inherit',cursor:'pointer',
          }}>Cancel</button>
          <button onClick={create} disabled={selected.size===0 || creating} style={{
            height:34,padding:'0 16px',borderRadius:7,border:'none',cursor:(creating || !selected.size)?'wait':'pointer',
            background:'var(--ux-accent)',color:'#fff',opacity:(selected.size && !creating)?1:0.5,
            fontWeight:700,fontSize:12.5,fontFamily:'inherit',
            display:'inline-flex',alignItems:'center',gap:6,
            boxShadow: (selected.size && !creating) ? '0 2px 8px color-mix(in oklab, var(--ux-accent) 30%, transparent)' : 'none',
          }}>
            <UxIcon name={creating ? 'loader-2' : 'external-link'} size={13}/>
            {creating ? 'Creating…' : `Create ${selected.size} ticket${selected.size===1?'':'s'}`}
          </button>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { JiraModal });
