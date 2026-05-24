// Mobile Preview — UXLens AI on a phone.  Shows two iPhone-framed screens
// that mirror the current product surface:
//   1. Dashboard (Cards view — score cards stacked vertically)
//   2. Finding detail (annotated thumbnail + AI commentary + fix)

const MobileView = ({dark, run}) => {
  const effectiveRun = run || HERO_RUN;
  return (
    <div style={{flex:1,overflow:'auto',background:'var(--ux-app-bg)',padding:'30px 24px 80px'}}
         className="ux-dotgrid">
      <div style={{maxWidth:880,margin:'0 auto'}}>
        <div style={{marginBottom:24}}>
          <div style={{fontSize:11,fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase',color:'var(--ux-accent)',marginBottom:4}}>Mobile</div>
          <div style={{fontSize:22,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.01em'}}>UXLens on the go</div>
          <div style={{fontSize:13,color:'var(--ux-fg-muted)',marginTop:4,maxWidth:580}}>How the current dashboard and a finding detail look on a phone — for stakeholders triaging from Slack notifications.</div>
        </div>

        {/* Two phones side-by-side */}
        <div style={{display:'flex',gap:40,justifyContent:'center',alignItems:'flex-start',flexWrap:'wrap'}}>
          <Phone label="Dashboard" caption="Scores at a glance, sized for thumb scrolling">
            <MobileDashboardScreen run={effectiveRun}/>
          </Phone>
          <Phone label="Finding detail" caption="Annotation + AI commentary + suggested fix">
            <MobileFindingScreen run={effectiveRun}/>
          </Phone>
        </div>
      </div>
    </div>
  );
};

// iPhone frame — 280 × 600 visible, dynamic island
const Phone = ({label, caption, children}) => (
  <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:14}}>
    <div style={{
      width:280, height:600, borderRadius:38, padding:8,
      background:'linear-gradient(180deg, #1a1a1a 0%, #0a0a0a 100%)',
      boxShadow:'0 30px 60px rgba(0,0,0,0.3), 0 12px 24px rgba(0,0,0,0.2), inset 0 0 0 2px #333',
      position:'relative',
    }}>
      <div style={{
        position:'absolute',top:14,left:'50%',transform:'translateX(-50%)',
        width:92,height:24,background:'#000',borderRadius:99,zIndex:5,
      }}/>
      <div style={{
        width:'100%',height:'100%',borderRadius:31,overflow:'hidden',
        background:'var(--ux-panel-bg)',position:'relative',
      }}>
        {/* Status bar */}
        <div style={{
          height:42,paddingTop:14,paddingLeft:24,paddingRight:24,display:'flex',alignItems:'center',justifyContent:'space-between',
          fontSize:13,fontWeight:600,color:'var(--ux-fg)',position:'relative',zIndex:1,
        }}>
          <span style={{fontVariantNumeric:'tabular-nums'}}>9:41</span>
          <span style={{display:'inline-flex',alignItems:'center',gap:5}}>
            <UxIcon name="signal" style={{width:13,height:13}}/>
            <UxIcon name="wifi" style={{width:13,height:13}}/>
            <span style={{
              width:22,height:11,border:'1px solid var(--ux-fg)',borderRadius:3,padding:1,
              display:'inline-flex',alignItems:'center',
            }}>
              <span style={{flex:1,height:'100%',background:'var(--ux-fg)',borderRadius:1}}/>
            </span>
          </span>
        </div>
        {children}
      </div>
    </div>
    <div style={{textAlign:'center'}}>
      <div style={{fontSize:13,fontWeight:600,color:'var(--ux-fg)'}}>{label}</div>
      <div style={{fontSize:11.5,color:'var(--ux-fg-muted)',marginTop:1,maxWidth:240}}>{caption}</div>
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────────────
// Screen: dashboard (scores)
// ─────────────────────────────────────────────────────────────────────
const MobileDashboardScreen = ({run}) => {
  const [scores, setScores] = React.useState(window.RUN_SCORES?.[run?.id] || []);
  React.useEffect(() => {
    let alive = true;
    if (!run?.id) return;
    window.getRunScores(run.id).then((s) => { if (alive) setScores(s); });
    return () => { alive = false; };
  }, [run?.id]);
  const visible = scores.filter(c => !run?.agents || run.agents.includes(c.agent));

  return (
    <div style={{height:'calc(100% - 42px)',overflow:'hidden',position:'relative',display:'flex',flexDirection:'column'}}>
      {/* Header */}
      <div style={{padding:'4px 16px 10px',borderBottom:'1px solid var(--ux-border)'}}>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          <div style={{
            width:24,height:24,borderRadius:6,
            background:'linear-gradient(135deg, var(--ux-accent), var(--ss-accent-500))',
            display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',flexShrink:0,
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="7" stroke="#fff" strokeWidth="2"/>
              <path d="m16.5 16.5 4 4" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:13.5,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.005em',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',lineHeight:1.2}}>{(run?.name || 'No reviews yet').split('—')[0].trim()}</div>
            <div style={{fontSize:10,color:'var(--ux-fg-muted)',marginTop:1}}>{run?.when ? `Updated ${run.when}` : '—'}</div>
          </div>
        </div>
      </div>

      {/* Findings count strip — counts derived from live FINDINGS for the run */}
      {(() => {
        const counts = FINDINGS.reduce((acc, f) => { acc[f.severity] = (acc[f.severity]||0) + 1; return acc; }, {});
        const total = FINDINGS.length;
        return (
          <div style={{padding:'8px 16px',display:'flex',gap:5}}>
            <SmallSev n={counts.critical} sev="critical"/>
            <SmallSev n={counts.high}     sev="high"/>
            <SmallSev n={counts.medium}   sev="medium"/>
            <SmallSev n={counts.low}      sev="low"/>
            <div style={{flex:1}}/>
            <span style={{fontSize:10.5,color:'var(--ux-fg-muted)',display:'inline-flex',alignItems:'center',gap:3}}>
              <span style={{fontVariantNumeric:'tabular-nums',fontWeight:700,color:'var(--ux-fg)'}}>{total}</span> findings
            </span>
          </div>
        );
      })()}

      {/* Score cards — 2 cols */}
      <div style={{flex:1,overflow:'auto',padding:'4px 14px 60px'}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
          {visible.map(c => (
            <div key={c.agent} style={{
              padding:'10px 12px',borderRadius:9,
              background:'var(--ux-panel-bg-alt)',border:'1px solid var(--ux-border)',
            }}>
              <div style={{fontSize:9.5,color:'var(--ux-fg-muted)',fontWeight:600,letterSpacing:'0.04em',textTransform:'uppercase',lineHeight:1.1,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{c.title}</div>
              <div style={{fontSize:22,fontWeight:700,color:c.color,letterSpacing:'-0.01em',marginTop:3,fontVariantNumeric:'tabular-nums',lineHeight:1}}>{c.score}</div>
              <div style={{height:3,background:'var(--ux-panel-bg)',borderRadius:99,marginTop:6,overflow:'hidden'}}>
                <div style={{width:`${c.score}%`,height:'100%',background:c.color}}/>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Floating Create Jira CTA */}
      <div style={{
        position:'absolute',left:12,right:12,bottom:50,
        padding:6,borderRadius:11,
        background:'rgba(255,255,255,0.95)',backdropFilter:'blur(12px)',
        border:'1px solid var(--ux-border)',
        boxShadow:'0 6px 16px rgba(0,0,0,0.10)',
      }}>
        <button style={{
          width:'100%',height:38,borderRadius:8,border:'none',cursor:'pointer',
          background:'var(--ux-accent)',color:'#fff',fontFamily:'inherit',fontWeight:700,fontSize:13,
          display:'inline-flex',alignItems:'center',justifyContent:'center',gap:5,
        }}>
          <UxIcon name="external-link" style={{width:13,height:13}}/>
          Create Jira tickets
        </button>
      </div>

      <MobileTabBar active="dashboard"/>
    </div>
  );
};

const SmallSev = ({n, sev}) => {
  if (!n) return null;
  const t = SEV[sev];
  return (
    <span style={{
      minWidth:22,height:16,padding:'0 5px',borderRadius:4,
      background:t.bg,color:t.color,
      display:'inline-flex',alignItems:'center',justifyContent:'center',
      fontSize:10,fontWeight:700,fontVariantNumeric:'tabular-nums',
    }}>{n}</span>
  );
};

// ─────────────────────────────────────────────────────────────────────
// Screen: single finding on mobile
// ─────────────────────────────────────────────────────────────────────
const MobileFindingScreen = ({run}) => {
  // Pick the highest-severity finding to show for this run.
  const RANK = { critical:4, high:3, medium:2, low:1, info:0 };
  const f = [...FINDINGS].sort((a,b)=>(RANK[b.severity]||0)-(RANK[a.severity]||0))[0];

  if (!f) {
    return (
      <div style={{height:'calc(100% - 42px)',overflow:'hidden',position:'relative',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:24,textAlign:'center'}}>
        <UxIcon name="inbox" style={{width:24,height:24,color:'var(--ux-fg-muted)',marginBottom:8}}/>
        <div style={{fontSize:13,fontWeight:600,color:'var(--ux-fg)'}}>No findings yet</div>
        <div style={{fontSize:11,color:'var(--ux-fg-muted)',marginTop:4,maxWidth:200,lineHeight:1.4}}>Run an audit to see findings on mobile.</div>
        <MobileTabBar active="findings"/>
      </div>
    );
  }

  const tok = sevToken(f.severity);
  const categoryToAgent = { accessibility:'a11y', cognitive:'cog', performance:'perf', mobile:'mobile', resilience:'resilience', seo:'seo', usability:'ux' };
  const meta = AGENT_META[categoryToAgent[f.category] || 'ux'];
  return (
    <div style={{height:'calc(100% - 42px)',overflow:'hidden',position:'relative',display:'flex',flexDirection:'column'}}>
      <div style={{padding:'4px 16px 8px',display:'flex',alignItems:'center',gap:6}}>
        <UxIcon name="arrow-left" style={{width:18,height:18,color:'var(--ux-fg-muted)'}}/>
        <span style={{flex:1,fontSize:13,fontWeight:600,color:'var(--ux-fg)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>Finding</span>
        <UxIcon name="bookmark" style={{width:16,height:16,color:'var(--ux-fg-muted)'}}/>
      </div>

      <div style={{flex:1,overflow:'auto',padding:'4px 16px 0'}}>
        {/* Severity hero */}
        <div style={{
          padding:'12px 14px',borderRadius:10,
          background:tok.bg,marginBottom:12,
          display:'flex',alignItems:'center',gap:10,
        }}>
          <span style={{
            width:34,height:34,borderRadius:8,background:tok.color,color:'#fff',
            display:'inline-flex',alignItems:'center',justifyContent:'center',flexShrink:0,
          }}>
            <UxIcon name={tok.icon} style={{width:17,height:17}}/>
          </span>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:9.5,fontWeight:700,color:tok.color,letterSpacing:'0.06em',textTransform:'uppercase'}}>{tok.label} · {f.id}</div>
            <div style={{fontSize:13.5,fontWeight:700,color:'var(--ux-fg)',lineHeight:1.3,marginTop:2}}>{f.title}</div>
          </div>
        </div>

        {/* Mini annotated screenshot */}
        <div style={{
          height:140,borderRadius:8,overflow:'hidden',border:'1px solid var(--ux-border)',marginBottom:12,position:'relative',
        }}>
          <AnnotatedScreenshot findings={[f]} scene={f.pin?.scene} subjectUrl={run?.subject_url || null} variant="pins" showShell={false}/>
        </div>

        {/* AI commentary */}
        <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:6}}>
          <span style={{width:20,height:20,borderRadius:5,background:`color-mix(in oklab, ${meta.color} 18%, transparent)`,color:meta.color,display:'inline-flex',alignItems:'center',justifyContent:'center'}}>
            <UxIcon name={meta.icon} style={{width:11,height:11}}/>
          </span>
          <span style={{fontSize:11,fontWeight:700,color:'var(--ux-fg)'}}>{meta.label} says</span>
          <div style={{flex:1}}/>
          <span style={{fontSize:10,color:'var(--ux-accent)',display:'inline-flex',alignItems:'center',gap:2}}>
            <UxIcon name="zap" style={{width:9,height:9}}/>{Math.round(f.confidence*100)}%
          </span>
        </div>
        <div style={{
          padding:'10px 12px',borderRadius:8,
          background:`color-mix(in oklab, ${meta.color} 6%, transparent)`,
          borderLeft:`3px solid ${meta.color}`,
          fontSize:11.5,lineHeight:1.5,color:'var(--ux-fg)',fontStyle:'italic',marginBottom:14,
        }}>
          "{f.quote}"
        </div>

        {/* Fix mini */}
        <div style={{fontSize:10,fontWeight:600,letterSpacing:'0.06em',textTransform:'uppercase',color:'var(--ux-fg-muted)',marginBottom:5}}>Suggested fix</div>
        <div style={{fontSize:11.5,color:'var(--ux-fg)',lineHeight:1.5,marginBottom:80}}>{f.fix || 'No fix suggestion was generated for this finding.'}</div>
      </div>

      {/* Bottom action bar */}
      <div style={{
        position:'absolute',left:8,right:8,bottom:50,
        background:'rgba(255,255,255,0.94)',backdropFilter:'blur(12px)',
        border:'1px solid var(--ux-border)',borderRadius:12,
        padding:'8px',display:'flex',gap:6,boxShadow:'0 6px 16px rgba(0,0,0,0.10)',
      }}>
        <button style={{
          width:42,height:42,borderRadius:10,border:'none',background:'var(--ux-panel-bg-alt)',
          color:'var(--ux-fg)',display:'inline-flex',alignItems:'center',justifyContent:'center',
        }}><UxIcon name="thumbs-down" style={{width:16,height:16}}/></button>
        <button style={{
          flex:1,height:42,borderRadius:10,border:'none',cursor:'pointer',
          background:'var(--ux-accent)',color:'#fff',fontFamily:'inherit',fontWeight:700,fontSize:13,
          display:'inline-flex',alignItems:'center',justifyContent:'center',gap:5,
        }}>
          <UxIcon name="external-link" style={{width:13,height:13}}/>
          Send to Jira
        </button>
      </div>
      <MobileTabBar active="findings"/>
    </div>
  );
};

const MobileTabBar = ({active}) => (
  <div style={{
    position:'absolute',left:0,right:0,bottom:0,
    height:50,borderTop:'1px solid var(--ux-border)',
    background:'var(--ux-panel-bg)',
    display:'flex',alignItems:'center',justifyContent:'space-around',
    paddingBottom:8,
  }}>
    {[
      {id:'dashboard', icon:'layout-grid'},
      {id:'findings',  icon:'list-checks'},
      {id:'settings',  icon:'user'},
    ].map(t=>(
      <div key={t.id} style={{
        display:'flex',flexDirection:'column',alignItems:'center',gap:1,
        color: active===t.id ? 'var(--ux-accent)' : 'var(--ux-fg-muted)',
      }}>
        <UxIcon name={t.icon} style={{width:18,height:18,strokeWidth: active===t.id?2:1.5}}/>
        <span style={{width:3,height:3,borderRadius:'50%',background: active===t.id ? 'var(--ux-accent)' : 'transparent'}}/>
      </div>
    ))}
  </div>
);

Object.assign(window, { MobileView });
