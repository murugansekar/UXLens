// Finding Detail — single finding deep dive with annotated screenshot,
// AI reasoning across 4 agents, code, test case, related findings.
//
// This file owns the host layout, header, screenshot panel, and tab strip.
// Each tab body lives in its own file (tab-reasoning.jsx / tab-fix.jsx /
// tab-test.jsx / tab-related.jsx). Two small helpers — `detailBtn` and
// `SectionLabel` + `ComingSoonCard` — are shared with the tab files and
// declared here so they're available script-wide.

function detailBtn(primary) {
  return {
    height:32,padding:'0 12px',borderRadius:7,cursor:'pointer',fontWeight:600,fontSize:12,fontFamily:'inherit',
    border:primary?'none':'1px solid var(--ux-border)',
    background: primary ? 'var(--ux-accent)' : 'var(--ux-panel-bg)',
    color: primary ? '#fff' : 'var(--ux-fg)',
    display:'inline-flex',alignItems:'center',
  };
}

const SectionLabel = ({icon, iconColor, label}) => (
  <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:8}}>
    <UxIcon name={icon} style={{width:13,height:13,color:iconColor}}/>
    <span style={{fontSize:10.5,fontWeight:700,letterSpacing:'0.06em',textTransform:'uppercase',color:'var(--ux-fg-muted)'}}>{label}</span>
  </div>
);

// Reusable "this section isn't generated yet" card.
const ComingSoonCard = ({title, body}) => (
  <div style={{
    padding:'14px 16px',borderRadius:8,
    background:'var(--ux-panel-bg-alt)',border:'1px dashed var(--ux-border-strong)',
    display:'flex',gap:12,alignItems:'flex-start',
  }}>
    <span style={{
      width:30,height:30,borderRadius:7,flexShrink:0,
      background:'var(--ux-accent-tint)',color:'var(--ux-accent)',
      display:'inline-flex',alignItems:'center',justifyContent:'center',
    }}>
      <UxIcon name="sparkles" style={{width:15,height:15}}/>
    </span>
    <div style={{flex:1,minWidth:0}}>
      <div style={{fontSize:12.5,fontWeight:600,color:'var(--ux-fg)'}}>{title} · coming soon</div>
      {body && <div style={{fontSize:11.5,color:'var(--ux-fg-muted)',marginTop:3,lineHeight:1.45}}>{body}</div>}
    </div>
  </div>
);

const FindingDetail = ({findingId='F-114', onBack, dark}) => {
  const f = FINDINGS.find(x=>x.id===findingId) || FINDINGS[0] || null;
  // ALL hooks must run on every render, so declare them before any early return.
  const [tab, setTab] = React.useState('reasoning');
  const [status, setStatus] = React.useState(f?.status || 'open');
  const [statusBusy, setStatusBusy] = React.useState(false);
  React.useEffect(() => { setStatus(f?.status || 'open'); }, [f?.id, f?.status]);
  // If the finding vanished (e.g. dismissed last item, run switched), bounce
  // back to the dashboard once mounted. Guard placed AFTER hooks above to keep
  // hook order stable.
  React.useEffect(() => { if (!f && onBack) onBack(); }, [f, onBack]);
  if (!f) {
    return (
      <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:'var(--ux-fg-muted)',fontSize:13}}>
        Finding no longer available — returning to dashboard…
      </div>
    );
  }
  const owningRun = RUNS.find(r => r.id === (f.run_id || HERO_RUN?.id)) || HERO_RUN;
  const tok = sevToken(f.severity, dark);
  const meta = AGENT_META[f.category==='accessibility'?'a11y':f.category==='cognitive'?'cog':'ux'];

  const setFindingStatus = async (next) => {
    if (!f?.id || statusBusy || status === next) return;
    setStatusBusy(true);
    try {
      const updated = await window.api.updateFinding(f.id, { status: next });
      setStatus(updated.status);
      // Sync window.FINDINGS so the dashboard reflects the change without a refetch.
      // Dismissed findings are filtered out of the default dashboard view to match backend behavior.
      window.FINDINGS = updated.status === 'dismissed'
        ? window.FINDINGS.filter(x => x.id !== f.id)
        : window.FINDINGS.map(x => x.id === f.id ? { ...x, status: updated.status } : x);
      window.dispatchEvent(new CustomEvent('uxlens:findings-changed'));
      window.notify(next === 'accepted' ? 'Accepted · finding marked as valid' : next === 'dismissed' ? 'Dismissed · finding marked as false positive' : 'Reopened · finding back in triage', next === 'dismissed' ? undefined : 'success');
    } catch (err) {
      window.notify(`Failed to update: ${err.message}`);
    } finally {
      setStatusBusy(false);
    }
  };

  return (
    <div style={{flex:1,display:'flex',flexDirection:'column',minHeight:0,overflow:'hidden'}}>
      {/* Header */}
      <div style={{
        padding:'16px 24px',background:'var(--ux-panel-bg)',borderBottom:'1px solid var(--ux-border)',
      }}>
        <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10}}>
          <button onClick={onBack} style={{
            display:'inline-flex',alignItems:'center',gap:4,padding:'4px 8px',borderRadius:6,
            background:'transparent',border:'none',color:'var(--ux-fg-muted)',cursor:'pointer',fontFamily:'inherit',fontSize:11.5,
          }}>
            <UxIcon name="arrow-left" style={{width:12,height:12}}/>
            Back to findings
          </button>
          <div style={{flex:1}}/>
          <div style={{display:'flex',gap:6}}>
            <button onClick={()=>setFindingStatus(status==='accepted' ? 'open' : 'accepted')} disabled={statusBusy} style={{
              ...detailBtn(false),
              ...(status==='accepted' ? {background:'var(--ux-accent-tint)', color:'var(--ux-accent-700)', borderColor:'var(--ux-accent)'} : {}),
              opacity: statusBusy ? 0.6 : 1, cursor: statusBusy ? 'wait' : 'pointer',
            }}>
              <UxIcon name={status==='accepted' ? 'check' : 'thumbs-up'} style={{width:12,height:12,marginRight:4}}/>
              {status==='accepted' ? 'Accepted' : 'Accept'}
            </button>
            <button onClick={()=>setFindingStatus(status==='dismissed' ? 'open' : 'dismissed')} disabled={statusBusy} style={{
              ...detailBtn(false),
              ...(status==='dismissed' ? {background:'var(--ux-panel-bg-alt)', color:'var(--ux-fg-muted)'} : {}),
              opacity: statusBusy ? 0.6 : 1, cursor: statusBusy ? 'wait' : 'pointer',
            }}>
              <UxIcon name={status==='dismissed' ? 'x' : 'thumbs-down'} style={{width:12,height:12,marginRight:4}}/>
              {status==='dismissed' ? 'Dismissed' : 'Dismiss'}
            </button>
            {f.jira_key && f.jira_url ? (
              <a href={f.jira_url} target="_blank" rel="noopener noreferrer" style={{...detailBtn(false), textDecoration:'none', display:'inline-flex', alignItems:'center'}}>
                <UxIcon name="external-link" style={{width:12,height:12,marginRight:5}}/>
                {f.jira_key}
              </a>
            ) : (
              <button onClick={async ()=>{
                if (!f?.id || !window.api) return;
                try {
                  const r = await window.api.sendToJira(f.id);
                  if (r.alreadyLinked) window.notify(`Already linked to ${r.external_id}`);
                  else window.notify(`Jira issue ${r.external_id} created`, 'success');
                  if (r.external_url) window.open(r.external_url, '_blank', 'noopener,noreferrer');
                  // Reflect locally so the link pill appears immediately.
                  if (r.external_id) {
                    window.FINDINGS = window.FINDINGS.map(x => x.id === f.id ? { ...x, jira_key: r.external_id, jira_url: r.external_url } : x);
                    window.dispatchEvent(new CustomEvent('uxlens:findings-changed'));
                  }
                } catch (e) { window.notify(e.message); }
              }} style={detailBtn(true)}>
                <UxIcon name="external-link" style={{width:12,height:12,marginRight:5}}/>
                Send to Jira
              </button>
            )}
          </div>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
          <span style={{
            fontSize:10.5,fontWeight:700,padding:'3px 10px',borderRadius:99,
            background:tok.bg,color:tok.color,letterSpacing:'0.05em',textTransform:'uppercase',
            display:'inline-flex',alignItems:'center',gap:5,
          }}>
            <UxIcon name={tok.icon} style={{width:11,height:11}}/>
            {tok.label}
          </span>
          <span style={{fontSize:11,padding:'2px 8px',borderRadius:99,background:`color-mix(in oklab, ${meta.color} 14%, transparent)`,color:meta.color,fontWeight:600,display:'inline-flex',alignItems:'center',gap:4}}>
            <UxIcon name={meta.icon} style={{width:11,height:11}}/>{meta.label}
          </span>
          {f.wcag && <span style={{fontSize:11,padding:'2px 8px',borderRadius:99,background:'rgba(113,86,245,0.12)',color:'#7158F5',fontWeight:600}}>WCAG {f.wcag}</span>}
          <span style={{fontSize:11,color:'var(--ux-fg-subtle)',fontFamily:'ui-monospace, SF Mono, monospace'}}>{f.id}</span>
          <div style={{flex:1}}/>
          <span style={{fontSize:11,color:'var(--ux-fg-muted)'}}>{f.component}</span>
        </div>
        <h1 style={{fontSize:22,fontWeight:700,letterSpacing:'-0.01em',color:'var(--ux-fg)',margin:0,lineHeight:1.25}}>
          {f.title}
        </h1>
      </div>

      <div style={{flex:1,display:'flex',minHeight:0,overflow:'hidden'}}>
        {/* Left: annotated screenshot */}
        <div style={{flex:1,minWidth:0,padding:'18px',background:'var(--ux-app-bg)',display:'flex',flexDirection:'column'}}
             className="ux-dotgrid">
          <div style={{flex:1,minHeight:0,position:'relative'}}>
            <AnnotatedScreenshot
              findings={[f]} scene={f.pin?.scene}
              selectedId={f.id} variant="pins" dark={dark}
              subjectUrl={owningRun?.subject_url || null}
              url={(owningRun?.subject || '') + '/surveys'}/>
          </div>
          {/* Quote band */}
          <div style={{
            marginTop:14,padding:'14px 18px',borderRadius:10,
            background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',
            display:'flex',gap:14,
          }}>
            <span style={{
              width:36,height:36,borderRadius:8,flexShrink:0,
              background:`color-mix(in oklab, ${meta.color} 16%, transparent)`,color:meta.color,
              display:'inline-flex',alignItems:'center',justifyContent:'center',
            }}>
              <UxIcon name={meta.icon} style={{width:18,height:18}}/>
            </span>
            <div>
              <div style={{fontSize:11,fontWeight:600,color:meta.color,marginBottom:4,letterSpacing:'0.04em',textTransform:'uppercase'}}>{meta.label} says</div>
              <div style={{fontSize:13.5,lineHeight:1.55,color:'var(--ux-fg)',fontStyle:'italic'}}>"{f.quote}"</div>
            </div>
          </div>
        </div>

        {/* Right: detail tabs */}
        <div style={{
          width:440,flexShrink:0,background:'var(--ux-panel-bg)',
          borderLeft:'1px solid var(--ux-border)',display:'flex',flexDirection:'column',overflow:'hidden',
        }}>
          {/* Tabs */}
          <div style={{display:'flex',padding:'0 18px',borderBottom:'1px solid var(--ux-border)',gap:4}}>
            {[
              {id:'reasoning',label:'Reasoning',icon:'brain'},
              {id:'fix',      label:'Fix',      icon:'wrench'},
              {id:'test',     label:'Test case',icon:'check-square'},
              {id:'related',  label:'Related',  icon:'git-branch',count:f.relatedCount},
            ].map(t=>(
              <button key={t.id} onClick={()=>setTab(t.id)} style={{
                padding:'12px 4px',marginRight:8,borderRadius:0,cursor:'pointer',
                background:'transparent',border:'none',
                color: tab===t.id ? 'var(--ux-accent)':'var(--ux-fg-muted)',
                fontWeight: tab===t.id ? 700 : 500, fontSize:12.5, fontFamily:'inherit',
                borderBottom: tab===t.id ? '2px solid var(--ux-accent)' : '2px solid transparent',
                display:'inline-flex',alignItems:'center',gap:5,
              }}>
                <UxIcon name={t.icon} style={{width:12,height:12}}/>
                {t.label}
                {t.count!=null && t.count>0 && <span style={{
                  fontSize:9.5,padding:'1px 5px',borderRadius:99,
                  background:'var(--ux-panel-bg-alt)',color:'var(--ux-fg-muted)',marginLeft:2,
                }}>{t.count}</span>}
              </button>
            ))}
          </div>

          <div style={{flex:1,overflow:'auto',padding:'18px 20px'}}>
            {tab==='reasoning' && <ReasoningTab f={f}/>}
            {tab==='fix'       && <FixTab f={f}/>}
            {tab==='test'      && <TestTab f={f}/>}
            {tab==='related'   && <RelatedTab f={f}/>}
          </div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { FindingDetail });
