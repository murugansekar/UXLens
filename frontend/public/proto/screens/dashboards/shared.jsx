// Shared building blocks for the three dashboard variants (a/b/c).
// All defined as top-level consts so Babel-standalone exposes them as
// globals usable by sibling dashboard files. JiraModal lives in
// screens/jira-modal.jsx (referenced from RunSummary + Variant B).

// ─── Variant switcher (the public entry point) ──────────────────────
const FindingsDashboard = ({ run=HERO_RUN, variation='A', onVariationChange, onOpenFinding, onBack, onEditConfig, dark, accent, loading=false }) => {
  const Variant = {A: FindingsDashboardA, B: FindingsDashboardB, C: FindingsDashboardC}[variation] || FindingsDashboardA;
  return <Variant run={run} onVariationChange={onVariationChange} variation={variation} onOpenFinding={onOpenFinding} onBack={onBack} onEditConfig={onEditConfig} dark={dark} loading={loading}/>;
};

// ─── Skeleton primitives ────────────────────────────────────────────
const SkeletonBlock = ({h=10, w='100%', radius=4, style={}}) => (
  <div className="ux-shimmer" style={{
    height:h, width:w, borderRadius:radius,
    ...style,
  }}/>
);

const SkeletonScoreCard = () => (
  <div style={{
    background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',
    borderRadius:12,padding:'14px 16px',display:'flex',flexDirection:'column',gap:12,
  }}>
    <div style={{display:'flex',alignItems:'center',gap:10}}>
      <SkeletonBlock h={36} w={36} radius={9}/>
      <div style={{flex:1,display:'flex',flexDirection:'column',gap:5}}>
        <SkeletonBlock h={11} w="55%"/>
        <SkeletonBlock h={9} w="35%"/>
      </div>
      <SkeletonBlock h={22} w={36} radius={6}/>
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:6}}>
      <SkeletonBlock h={6} w="100%" radius={99}/>
      <SkeletonBlock h={6} w="100%" radius={99}/>
      <SkeletonBlock h={6} w="100%" radius={99}/>
    </div>
  </div>
);

const SkeletonFindingCard = () => (
  <div style={{
    background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',
    borderRadius:10,padding:'12px 14px',display:'flex',flexDirection:'column',gap:8,
  }}>
    <div style={{display:'flex',alignItems:'center',gap:8}}>
      <SkeletonBlock h={18} w={56} radius={99}/>
      <SkeletonBlock h={10} w="40%"/>
    </div>
    <SkeletonBlock h={12} w="85%"/>
    <SkeletonBlock h={10} w="60%"/>
  </div>
);

const SkeletonKanbanColumn = ({label}) => (
  <div style={{
    flex:1,minWidth:240,
    background:'var(--ux-panel-bg-alt)',borderRadius:10,
    padding:'10px 10px 14px',display:'flex',flexDirection:'column',gap:10,
  }}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'2px 4px 6px'}}>
      <span style={{fontSize:11,fontWeight:700,letterSpacing:'0.04em',textTransform:'uppercase',color:'var(--ux-fg-muted)'}}>{label}</span>
      <SkeletonBlock h={14} w={22} radius={6}/>
    </div>
    <SkeletonFindingCard/>
    <SkeletonFindingCard/>
  </div>
);

// ─── ViewSwitcher (A/B/C segmented control) ─────────────────────────
const ViewSwitcher = ({variation, onChange}) => {
  const opts = [
    {id:'B', label:'Cards',   icon:'layout-grid', sub:'scores + kanban'},
    {id:'A', label:'Triage',  icon:'list-tree',   sub:'list + screenshot'},
    {id:'C', label:'Heatmap', icon:'flame',       sub:'one big screenshot'},
  ];
  return (
    <div style={{display:'flex',gap:4,padding:3,background:'var(--ux-panel-bg-alt)',border:'1px solid var(--ux-border)',borderRadius:9}}>
      {opts.map(o=>{
        const on = variation===o.id;
        return (
          <button key={o.id} onClick={()=>onChange&&onChange(o.id)}
            title={`${o.label} · ${o.sub}`}
            style={{
              height:30,padding:'0 11px',borderRadius:6,cursor:'pointer',border:'none',
              background: on ? 'var(--ux-panel-bg)' : 'transparent',
              color: on ? 'var(--ux-fg)' : 'var(--ux-fg-muted)',
              fontWeight: on ? 700 : 500, fontSize:12, fontFamily:'inherit',
              boxShadow: on ? '0 1px 2px rgba(15,23,42,0.08)' : 'none',
              display:'inline-flex',alignItems:'center',gap:6,
            }}>
            <UxIcon name={o.icon} style={{width:13,height:13, color: on?'var(--ux-accent)':'var(--ux-fg-muted)'}}/>
            {o.label}
          </button>
        );
      })}
    </div>
  );
};

// ─── RunSummary banner ──────────────────────────────────────────────
function summaryBtn(primary) {
  return {
    height:34,padding:'0 14px',borderRadius:7,cursor:'pointer',fontWeight:600,fontSize:12,fontFamily:'inherit',
    display:'inline-flex',alignItems:'center',
    border:primary?'none':'1px solid var(--ux-border)',
    background: primary ? 'var(--ux-accent)' : 'var(--ux-panel-bg)',
    color: primary ? '#fff' : 'var(--ux-fg)',
  };
}

const RunSummary = ({run=HERO_RUN, onBack, variant, variation, onVariationChange, onEditConfig}) => {
  const r = run;
  const [jiraOpen, setJiraOpen] = React.useState(false);
  const [reauditing, setReauditing] = React.useState(false);
  const status = r?.status;
  const isBusy = status === 'queued' || status === 'running';
  const canAudit = (r?.type === 'image' && !!r?.subject_url) || (r?.type === 'url' && !!r?.subject);

  const doReaudit = async () => {
    if (!window.api || !r?.id || reauditing) return;
    setReauditing(true);
    try { await window.api.reaudit(r.id); }
    catch (e) { console.warn('reaudit failed', e.message); }
    finally { setReauditing(false); }
  };

  return (
    <div style={{
      padding:'14px 24px',background:'var(--ux-panel-bg)',borderBottom:'1px solid var(--ux-border)',
      flexShrink:0,display:'flex',flexDirection:'column',gap:12,
    }}>
      <div style={{display:'flex',alignItems:'center',gap:10}}>
        {status && status !== 'complete' && (
          <span style={{
            display:'inline-flex',alignItems:'center',gap:6,
            padding:'4px 10px',borderRadius:99,fontSize:11,fontWeight:600,
            background: status === 'failed' ? 'var(--ux-sev-high)' : 'var(--ux-accent-tint)',
            color: status === 'failed' ? '#fff' : 'var(--ux-accent-700)',
          }}>
            <UxIcon name={isBusy ? 'loader-2' : status === 'failed' ? 'alert-triangle' : 'check'} style={{width:11,height:11}}/>
            {status}
          </span>
        )}
        <div style={{flex:1}}/>
        {canAudit && (
          <button onClick={doReaudit} disabled={isBusy || reauditing} style={{
            ...summaryBtn(false),
            opacity: (isBusy || reauditing) ? 0.6 : 1,
            cursor: (isBusy || reauditing) ? 'wait' : 'pointer',
          }}>
            <UxIcon name={(isBusy || reauditing) ? 'loader-2' : 'sparkles'} style={{width:13,height:13,marginRight:5}}/>
            {isBusy ? 'Auditing…' : reauditing ? 'Starting…' : 'Re-run audit'}
          </button>
        )}
        <button onClick={()=>setJiraOpen(true)} style={summaryBtn(true)}><UxIcon name="external-link" style={{width:13,height:13,marginRight:5}}/>Create Jira tickets</button>
      </div>
      <JiraModal open={jiraOpen} onClose={()=>setJiraOpen(false)}/>
    </div>
  );
};

const ScoreCircle = ({score, label, size=72}) => {
  const r = (size-8)/2;
  const c = 2*Math.PI*r;
  const dash = (score/100)*c;
  const color = score>=85 ? 'var(--ss-positive-500)' : score>=70 ? 'var(--ss-warning-500)' : 'var(--ss-negative-500)';
  return (
    <div style={{position:'relative',width:size,height:size,flexShrink:0}}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{transform:'rotate(-90deg)'}}>
        <circle cx={size/2} cy={size/2} r={r} stroke="var(--ux-border)" strokeWidth="5" fill="none"/>
        <circle cx={size/2} cy={size/2} r={r} stroke={color} strokeWidth="5" fill="none"
                strokeDasharray={`${dash} ${c}`} strokeLinecap="round"/>
      </svg>
      <div style={{
        position:'absolute',inset:0,display:'flex',flexDirection:'column',
        alignItems:'center',justifyContent:'center',
      }}>
        <div style={{fontSize:size>56?20:16,fontWeight:700,color:'var(--ux-fg)',lineHeight:1,fontVariantNumeric:'tabular-nums',letterSpacing:'-0.01em'}}>{score}</div>
        <div style={{fontSize:8.5,color:'var(--ux-fg-muted)',fontWeight:600,letterSpacing:'0.04em',textTransform:'uppercase',marginTop:1}}>{label}</div>
      </div>
    </div>
  );
};

// ─── Filter chips ────────────────────────────────────────────────────
const SevFilterChips = ({active, onChange}) => (
  <div style={{display:'flex',gap:6}}>
    {['critical','high','medium','low'].map(s=>{
      const tok = SEV[s];
      const on = active===s;
      const n = FINDINGS.filter(f=>f.severity===s).length;
      return (
        <button key={s} onClick={()=>onChange(on?null:s)} style={{
          height:26,padding:'0 9px',borderRadius:99,cursor:'pointer',
          border: on?`1.5px solid ${tok.color}`:'1px solid var(--ux-border)',
          background: on?tok.bg:'var(--ux-panel-bg)',
          color: on?tok.color:'var(--ux-fg)',
          fontWeight: on?700:500,fontSize:11.5,fontFamily:'inherit',
          display:'inline-flex',alignItems:'center',gap:5,
        }}>
          <span style={{width:7,height:7,borderRadius:'50%',background:tok.color}}/>
          {tok.label}
          <span style={{opacity:.5,fontVariantNumeric:'tabular-nums'}}>{n}</span>
        </button>
      );
    })}
  </div>
);

const AgentFilterChips = ({active, onChange}) => {
  const cats = [
    {id:'usability',     label:'UX',           icon:'eye'},
    {id:'accessibility', label:'Accessibility',icon:'accessibility'},
    {id:'cognitive',     label:'Cognitive',    icon:'brain'},
  ];
  return (
    <div style={{display:'flex',gap:6}}>
      {cats.map(c=>{
        const on = active===c.id;
        return (
          <button key={c.id} onClick={()=>onChange(on?null:c.id)} style={{
            height:26,padding:'0 9px',borderRadius:99,cursor:'pointer',
            border: on?'1.5px solid var(--ux-accent)':'1px solid var(--ux-border)',
            background: on?'var(--ux-accent-tint)':'var(--ux-panel-bg)',
            color: on?'var(--ux-accent-700)':'var(--ux-fg)',
            fontWeight: on?600:500,fontSize:11.5,fontFamily:'inherit',
            display:'inline-flex',alignItems:'center',gap:5,
          }}>
            <UxIcon name={c.icon} style={{width:11,height:11}}/>
            {c.label}
          </button>
        );
      })}
    </div>
  );
};

const SceneSwitcher = ({current}) => {
  const scenes = [...new Set(FINDINGS.map(f=>f.pin?.scene).filter(Boolean))];
  return (
    <div style={{display:'flex',gap:4,padding:3,background:'var(--ux-panel-bg-alt)',border:'1px solid var(--ux-border)',borderRadius:7}}>
      {scenes.slice(0,5).map(s=>(
        <span key={s} style={{
          fontSize:10.5,padding:'2px 8px',borderRadius:4,fontWeight: s===current?600:500,
          background: s===current?'var(--ux-panel-bg)':'transparent',
          color: s===current?'var(--ux-fg)':'var(--ux-fg-muted)',
        }}>{s.replace('-',' ')}</span>
      ))}
    </div>
  );
};

// ─── List + reasoning components (used by variant A) ────────────────
const FindingListItem = ({f, selected, onClick}) => {
  const tok = sevToken(f.severity, document.body.dataset.theme==='dark');
  const meta = AGENT_META[f.category==='accessibility'?'a11y':f.category==='cognitive'?'cog':'ux'];
  return (
    <button onClick={onClick} style={{
      display:'flex',flexDirection:'column',gap:5,width:'100%',
      padding:'12px 16px',border:'none',borderLeft: selected?`3px solid ${tok.color}`:'3px solid transparent',
      borderBottom:'1px solid var(--ux-border)',
      background: selected?'var(--ux-panel-bg-alt)':'var(--ux-panel-bg)',
      cursor:'pointer',fontFamily:'inherit',color:'var(--ux-fg)',textAlign:'left',
    }}>
      <div style={{display:'flex',alignItems:'center',gap:6}}>
        <span style={{
          fontSize:9,fontWeight:700,padding:'2px 7px',borderRadius:99,
          background:tok.bg,color:tok.color,letterSpacing:'0.04em',textTransform:'uppercase',
        }}>{tok.label}</span>
        <span style={{
          fontSize:10,padding:'2px 6px',borderRadius:99,
          background:`color-mix(in oklab, ${meta.color} 14%, transparent)`,
          color:meta.color,fontWeight:600,display:'inline-flex',alignItems:'center',gap:3,
        }}>
          <UxIcon name={meta.icon} style={{width:9,height:9,strokeWidth:2}}/>
          {meta.label}
        </span>
        <div style={{flex:1}}/>
        <span style={{fontSize:10,color:'var(--ux-fg-subtle)',fontFamily:'ui-monospace, SF Mono, monospace'}}>{f.id}</span>
      </div>
      <div style={{fontSize:13,fontWeight:600,color:'var(--ux-fg)',lineHeight:1.35}}>{f.title}</div>
      <div style={{display:'flex',alignItems:'center',gap:8,fontSize:10.5,color:'var(--ux-fg-muted)'}}>
        <UxIcon name="code-2" style={{width:11,height:11}}/>
        <span style={{fontFamily:'ui-monospace, SF Mono, monospace'}}>{f.component}</span>
        {f.relatedCount>0 && <>
          <span style={{opacity:.4}}>·</span>
          <span>{f.relatedCount} related</span>
        </>}
        <div style={{flex:1}}/>
        <span style={{display:'inline-flex',alignItems:'center',gap:3,color:'var(--ux-accent)'}}>
          <UxIcon name="zap" style={{width:10,height:10}}/>
          {Math.round(f.confidence*100)}%
        </span>
      </div>
    </button>
  );
};

const FindingReasoningPanel = ({f, onOpenFinding}) => {
  const tok = sevToken(f.severity, document.body.dataset.theme==='dark');
  const meta = AGENT_META[f.category==='accessibility'?'a11y':f.category==='cognitive'?'cog':'ux'];
  return (
    <div style={{display:'flex',flexDirection:'column',minHeight:0,flex:1}}>
      <div style={{padding:'18px 20px 12px',borderBottom:'1px solid var(--ux-border)'}}>
        <div style={{display:'flex',alignItems:'center',gap:7,marginBottom:8}}>
          <span style={{
            fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:99,
            background:tok.bg,color:tok.color,letterSpacing:'0.05em',textTransform:'uppercase',
          }}>{tok.label}</span>
          <span style={{fontSize:10.5,fontFamily:'ui-monospace, SF Mono, monospace',color:'var(--ux-fg-subtle)'}}>{f.id}</span>
          {f.wcag && <span style={{fontSize:10,padding:'2px 7px',borderRadius:4,background:'rgba(113,86,245,0.12)',color:'#7158F5',fontWeight:600}}>WCAG {f.wcag.split(' ')[0]}</span>}
        </div>
        <div style={{fontSize:16,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.005em',lineHeight:1.3}}>{f.title}</div>
      </div>

      <div style={{padding:'14px 20px',display:'flex',flexDirection:'column',gap:14,overflow:'auto'}}>
        {/* AI commentary */}
        <Section icon="message-square-quote" iconColor={meta.color} label={`${meta.label} commentary`}>
          <div style={{
            background:`color-mix(in oklab, ${meta.color} 7%, transparent)`,
            borderLeft:`3px solid ${meta.color}`,padding:'10px 14px',borderRadius:'0 8px 8px 0',
            fontSize:12.5,lineHeight:1.55,color:'var(--ux-fg)',fontStyle:'italic',
          }}>
            "{f.quote}"
          </div>
          <div style={{display:'flex',gap:14,marginTop:8,fontSize:10.5,color:'var(--ux-fg-muted)'}}>
            <span><b style={{color:'var(--ux-accent)'}}>{Math.round(f.confidence*100)}%</b> confidence</span>
            <span>·</span>
            <span>{f.impact}</span>
            <span>·</span>
            <span>{f.relatedCount} related</span>
          </div>
        </Section>

        {/* Suggested fix */}
        <Section icon="wrench" iconColor="var(--ss-positive-500)" label="Suggested fix">
          <div style={{fontSize:12.5,lineHeight:1.5,color:'var(--ux-fg)'}}>{f.fix}</div>
          <pre style={{
            margin:'8px 0 0',padding:'10px 12px',borderRadius:7,
            background:'var(--ux-panel-bg-alt)',border:'1px solid var(--ux-border)',
            fontFamily:'ui-monospace, SF Mono, monospace',fontSize:11.5,lineHeight:1.5,
            color:'var(--ux-fg)',overflowX:'auto',whiteSpace:'pre-wrap',
          }}>{f.code}</pre>
        </Section>

        {/* Test case */}
        <Section icon="check-square" iconColor="#7158F5" label="Generated test case">
          <div style={{
            padding:'10px 12px',borderRadius:7,
            border:'1px solid var(--ux-border)',background:'var(--ux-panel-bg-alt)',
          }}>
            <div style={{fontSize:10,color:'var(--ux-fg-muted)',marginBottom:3,fontFamily:'ui-monospace, SF Mono, monospace'}}>TC · auto-generated</div>
            <div style={{fontSize:12.5,color:'var(--ux-fg)',lineHeight:1.45}}>{f.test}</div>
          </div>
        </Section>

        {/* Actions */}
        <div style={{display:'flex',gap:6,marginTop:4}}>
          <button onClick={()=>onOpenFinding(f.id)} style={{
            flex:1,height:36,borderRadius:7,border:'none',cursor:'pointer',
            background:'var(--ux-accent)',color:'#fff',fontWeight:600,fontSize:12,fontFamily:'inherit',
            display:'inline-flex',alignItems:'center',justifyContent:'center',gap:5,
          }}>
            <UxIcon name="external-link" style={{width:12,height:12}}/>
            Open full detail
          </button>
          {f.jira_key && f.jira_url ? (
            <a href={f.jira_url} target="_blank" rel="noopener noreferrer" style={{
              height:36,padding:'0 12px',borderRadius:7,border:'1px solid var(--ux-border)',
              background:'var(--ux-accent-tint)',color:'var(--ux-accent-700)',fontWeight:600,fontSize:12,fontFamily:'inherit',
              display:'inline-flex',alignItems:'center',gap:5,textDecoration:'none',
            }} title={`Open ${f.jira_key} in Jira`}>
              <UxIcon name="external-link" style={{width:12,height:12}}/>{f.jira_key}
            </a>
          ) : (
            <button onClick={async ()=>{
              if (!f?.id || !window.api) return;
              try {
                const r = await window.api.sendToJira(f.id);
                if (r.alreadyLinked) window.notify(`Already linked to ${r.external_id}`);
                else window.notify(`Jira issue ${r.external_id} created`, 'success');
                if (r.external_url) window.open(r.external_url, '_blank', 'noopener,noreferrer');
                if (r.external_id) {
                  window.FINDINGS = window.FINDINGS.map(x => x.id === f.id ? { ...x, jira_key: r.external_id, jira_url: r.external_url } : x);
                  window.dispatchEvent(new CustomEvent('uxlens:findings-changed'));
                }
              } catch (e) { window.notify(e.message); }
            }} style={{
              height:36,padding:'0 12px',borderRadius:7,border:'1px solid var(--ux-border)',
              background:'var(--ux-panel-bg)',color:'var(--ux-fg)',cursor:'pointer',fontWeight:600,fontSize:12,fontFamily:'inherit',
            }} title="Send to Jira">
              <UxIcon name="external-link" style={{width:12,height:12,marginRight:4}}/>Jira
            </button>
          )}
          <button onClick={async ()=>{
            if (!f?.id || !window.api) return;
            try {
              await window.api.updateFinding(f.id, { status: 'dismissed' });
              window.FINDINGS = window.FINDINGS.filter(x => x.id !== f.id);
              window.dispatchEvent(new CustomEvent('uxlens:findings-changed'));
              window.notify('Dismissed · finding marked as false positive');
            } catch (e) { window.notify(`Failed: ${e.message}`); }
          }} className="ux-icon-btn" style={{
            width:36,height:36,borderRadius:7,border:'1px solid var(--ux-border)',
            background:'var(--ux-panel-bg)',color:'var(--ux-fg)',cursor:'pointer',
            display:'inline-flex',alignItems:'center',justifyContent:'center',
          }} title="Dismiss"><UxIcon name="x" style={{width:13,height:13}}/></button>
        </div>
      </div>
    </div>
  );
};

const Section = ({icon, iconColor, label, children}) => (
  <div>
    <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:6}}>
      <UxIcon name={icon} style={{width:13,height:13,color:iconColor}}/>
      <span style={{fontSize:10.5,fontWeight:600,letterSpacing:'0.06em',textTransform:'uppercase',color:'var(--ux-fg-muted)'}}>{label}</span>
    </div>
    {children}
  </div>
);

// ─── Scorecard ───────────────────────────────────────────────────────
const ScoreCard = ({title, score, sub, color, breakdown, numeric}) => {
  return (
    <div style={{
      background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',borderRadius:12,
      padding:'16px 18px',position:'relative',overflow:'hidden',
    }}>
      <div style={{fontSize:11,fontWeight:600,color:'var(--ux-fg-muted)',letterSpacing:'0.04em',textTransform:'uppercase',marginBottom:8}}>{title}</div>
      <div style={{display:'flex',alignItems:'baseline',gap:8,marginBottom:4}}>
        <span style={{fontSize:36,fontWeight:700,color,letterSpacing:'-0.02em',lineHeight:1,fontVariantNumeric:'tabular-nums'}}>{score}{numeric?'':''}</span>
      </div>
      <div style={{fontSize:11,color:'var(--ux-fg-muted)',marginBottom:14}}>{sub}</div>
      {/* Breakdown bars */}
      <div style={{display:'flex',flexDirection:'column',gap:5}}>
        {breakdown.map(([l,v])=>(
          <div key={l} style={{display:'flex',alignItems:'center',gap:6,fontSize:10.5}}>
            <span style={{width:80,color:'var(--ux-fg-muted)'}}>{l}</span>
            <div style={{flex:1,height:4,background:'var(--ux-panel-bg-alt)',borderRadius:99,overflow:'hidden'}}>
              <div style={{width:`${numeric?Math.min(100,v*4):v}%`,height:'100%',background:color,borderRadius:99}}/>
            </div>
            <span style={{width:24,textAlign:'right',color:'var(--ux-fg)',fontWeight:600,fontVariantNumeric:'tabular-nums'}}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Kanban (Variant B) ──────────────────────────────────────────────
const KanbanColumn = ({sev, list, onOpen}) => {
  const tok = SEV[sev];
  return (
    <div style={{
      background:'var(--ux-panel-bg-alt)',borderRadius:10,padding:10,
      border:'1px solid var(--ux-border)',display:'flex',flexDirection:'column',gap:8,
    }}>
      <div style={{
        display:'flex',alignItems:'center',gap:6,padding:'4px 6px',
      }}>
        <span style={{width:8,height:8,borderRadius:'50%',background:tok.color}}/>
        <span style={{fontSize:11.5,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'0.02em',textTransform:'uppercase'}}>{tok.label}</span>
        <div style={{flex:1}}/>
        <span style={{
          fontSize:11,fontWeight:700,padding:'2px 7px',borderRadius:99,
          background:tok.bg,color:tok.color,fontVariantNumeric:'tabular-nums',
        }}>{list.length}</span>
      </div>
      {list.length===0 ? (
        <div style={{padding:'14px 8px',textAlign:'center',fontSize:11,color:'var(--ux-fg-subtle)',border:'1px dashed var(--ux-border)',borderRadius:8}}>
          No findings
        </div>
      ) : list.map(f=>(
        <KanbanCard key={f.id} f={f} onOpen={()=>onOpen(f.id)}/>
      ))}
    </div>
  );
};

const KanbanCard = ({f, onOpen}) => {
  const meta = AGENT_META[f.category==='accessibility'?'a11y':f.category==='cognitive'?'cog':'ux'];
  return (
    <button onClick={onOpen} style={{
      background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',borderRadius:8,padding:'10px 12px',
      textAlign:'left',cursor:'pointer',fontFamily:'inherit',color:'var(--ux-fg)',
      display:'flex',flexDirection:'column',gap:6,
    }}>
      <div style={{display:'flex',alignItems:'center',gap:5}}>
        <span style={{
          width:20,height:20,borderRadius:4,
          background:`color-mix(in oklab, ${meta.color} 14%, transparent)`,color:meta.color,
          display:'inline-flex',alignItems:'center',justifyContent:'center',
        }}>
          <UxIcon name={meta.icon} style={{width:11,height:11,strokeWidth:2}}/>
        </span>
        <span style={{fontSize:10,color:'var(--ux-fg-subtle)',fontFamily:'ui-monospace, SF Mono, monospace'}}>{f.id}</span>
        <div style={{flex:1}}/>
        <span style={{fontSize:10,color:'var(--ux-accent)',display:'inline-flex',alignItems:'center',gap:2}}>
          <UxIcon name="zap" style={{width:9,height:9}}/>{Math.round(f.confidence*100)}%
        </span>
      </div>
      <div style={{fontSize:12.5,fontWeight:600,lineHeight:1.35,color:'var(--ux-fg)'}}>{f.title}</div>
      <div style={{display:'flex',alignItems:'center',gap:6,marginTop:1,minHeight:14}}>
        {f.component && <div style={{fontSize:10.5,color:'var(--ux-fg-muted)',fontFamily:'ui-monospace, SF Mono, monospace'}}>{f.component}</div>}
        <div style={{flex:1}}/>
        {f.jira_key && (
          <span style={{
            fontSize:9.5,fontWeight:700,padding:'2px 6px',borderRadius:99,
            background:'var(--ux-accent-tint)',color:'var(--ux-accent-700)',
            letterSpacing:'0.03em',
          }}>{f.jira_key}</span>
        )}
      </div>
    </button>
  );
};

// ─── FindingMiniCard (Variant C drill-down) ──────────────────────────
const FindingMiniCard = ({f, selected, onClick, onOpen}) => {
  const tok = sevToken(f.severity, document.body.dataset.theme==='dark');
  return (
    <div onClick={onClick} style={{
      padding:'10px 12px',borderRadius:8,cursor:'pointer',
      border: selected ? `1.5px solid ${tok.color}` : '1px solid var(--ux-border)',
      background: selected ? tok.bg : 'var(--ux-panel-bg)',
    }}>
      <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:5}}>
        <span style={{width:8,height:8,borderRadius:'50%',background:tok.color}}/>
        <span style={{fontSize:10,fontWeight:700,color:tok.color,letterSpacing:'0.04em',textTransform:'uppercase'}}>{tok.label}</span>
        <span style={{fontSize:9.5,color:'var(--ux-fg-subtle)',fontFamily:'ui-monospace, SF Mono, monospace'}}>{f.id}</span>
        <div style={{flex:1}}/>
        <button onClick={(e)=>{e.stopPropagation();onOpen()}}
          style={{appearance:'none',background:'transparent',border:'none',color:'var(--ux-fg-muted)',cursor:'pointer',padding:0,display:'inline-flex'}}>
          <UxIcon name="external-link" style={{width:12,height:12}}/>
        </button>
      </div>
      <div style={{fontSize:12.5,fontWeight:600,color:'var(--ux-fg)',lineHeight:1.35}}>{f.title}</div>
    </div>
  );
};

// ─── AnalysisBanner ──────────────────────────────────────────────────
// Shown across all dashboard variants while a run is queued/running.
// No outer margin — the caller positions it.
const AnalysisBanner = () => (
  <div style={{
    display:'flex',alignItems:'center',gap:12,
    padding:'12px 16px',borderRadius:10,
    background:'var(--ux-accent-tint)',border:'1px solid color-mix(in oklab, var(--ux-accent) 30%, transparent)',
  }}>
    <span style={{
      width:30,height:30,borderRadius:8,flexShrink:0,
      background:'var(--ux-accent)',color:'#fff',
      display:'inline-flex',alignItems:'center',justifyContent:'center',
    }}>
      <UxIcon name="loader-2" style={{width:15,height:15}}/>
    </span>
    <div style={{flex:1,minWidth:0}}>
      <div style={{fontSize:12.5,fontWeight:700,color:'var(--ux-accent-700)',letterSpacing:'-0.005em'}}>
        Analysis in progress
      </div>
      <div style={{fontSize:11.5,color:'var(--ux-fg-muted)',marginTop:2,lineHeight:1.45}}>
        UXLens is analyzing the screenshot. Findings and scores will appear here as soon as the audit completes — usually 30–60 seconds.
      </div>
    </div>
  </div>
);

Object.assign(window, { FindingsDashboard });
