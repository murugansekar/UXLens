// UXLens App Chrome — sidebar (with workspace/team), topbar (with global search,
// run progress, account).  Dark mode aware. Built specifically for this product
// rather than reusing the previous sidebar pattern.

const UXSidebar = ({active, onNav, dark, selectedRunId, onSelectRun, onNewReview, onHelpOpen, onSettingsOpen}) => {
  return (
    <aside style={{
      width:248, flexShrink:0, height:'100%',
      background:'var(--ux-panel-bg)',
      borderRight:'1px solid var(--ux-border)',
      display:'flex', flexDirection:'column', padding:'14px 12px',
      transition:'background .15s, border-color .15s',
    }}>
      {/* Brand */}
      <div style={{display:'flex',alignItems:'center',gap:10,padding:'2px 6px 16px'}}>
        <div style={{
          width:32,height:32,borderRadius:9,
          background:'linear-gradient(135deg, var(--ux-accent) 0%, var(--ss-accent-500) 100%)',
          display:'flex',alignItems:'center',justifyContent:'center',
          boxShadow:'inset 0 1px 0 rgba(255,255,255,0.3), 0 4px 12px rgba(0,130,141,0.20)',
          flexShrink:0,
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" stroke="#fff" strokeWidth="2"/>
            <path d="m16.5 16.5 4 4" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
            <circle cx="11" cy="11" r="2.5" fill="#fff"/>
          </svg>
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:14.5,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.01em',lineHeight:1.1}}>
            UXLens <span style={{color:'var(--ux-accent)'}}>AI</span>
          </div>
          <div style={{fontSize:10.5,color:'var(--ux-fg-muted)',marginTop:2}}>UX & a11y reviewer</div>
        </div>
      </div>

      {/* Configured reviews list */}
      <div style={{
        padding:'0 6px 6px',display:'flex',alignItems:'center',justifyContent:'space-between',
      }}>
        <span style={{fontSize:10.5,fontWeight:600,letterSpacing:'0.08em',textTransform:'uppercase',color:'var(--ux-fg-subtle)'}}>Reviews</span>
        <span style={{fontSize:10,color:'var(--ux-fg-subtle)',fontVariantNumeric:'tabular-nums'}}>{RUNS.length}</span>
      </div>
      <div style={{flex:1,display:'flex',flexDirection:'column',gap:1,overflowY:'auto',margin:'0 -4px',padding:'0 4px'}}>
        {RUNS.map(run=>(
          <RunListItem key={run.id} run={run}
            selected={selectedRunId===run.id && active==='findings'}
            onClick={()=>onSelectRun&&onSelectRun(run.id)}/>
        ))}
        {/* New review CTA — sits at end of the list */}
        <button onClick={onNewReview} style={{
          display:'flex',alignItems:'center',gap:9,width:'100%',marginTop:6,
          padding:'8px 9px',borderRadius:7,cursor:'pointer',
          border:'1px dashed var(--ux-border-strong)',
          background:'transparent',color:'var(--ux-fg-muted)',
          fontFamily:'inherit',fontSize:12.5,fontWeight:600,textAlign:'left',
          transition:'all .15s',
        }}
          onMouseEnter={(e)=>{e.currentTarget.style.background='var(--ux-accent-tint)';e.currentTarget.style.color='var(--ux-accent)';e.currentTarget.style.borderColor='var(--ux-accent)'}}
          onMouseLeave={(e)=>{e.currentTarget.style.background='transparent';e.currentTarget.style.color='var(--ux-fg-muted)';e.currentTarget.style.borderColor='var(--ux-border-strong)'}}>
          <span style={{
            width:26,height:26,borderRadius:7,flexShrink:0,
            border:'1px dashed currentColor',
            display:'inline-flex',alignItems:'center',justifyContent:'center',
          }}>
            <UxIcon name="plus" size={13}/>
          </span>
          New review
        </button>
      </div>

      {/* Footer */}
      <div style={{
        marginTop:10,paddingTop:10,borderTop:'1px solid var(--ux-border)',
        display:'flex',flexDirection:'column',gap:1,
      }}>
        <GithubRow/>
        <div style={{height:1,background:'var(--ux-border)',margin:'6px 4px'}}/>
        {[
          {id:'prefs',    icon:'sliders-horizontal',label:'Preferences', tweaks:true, tooltip:'Theme, accent & dashboard view'},
          {id:'settings', icon:'settings',          label:'Settings',     tooltip:'Configure Jira & Bitbucket', settings:true},
          {id:'help',     icon:'life-buoy',         label:'Help & docs', help:true},
        ].map(it=>(
          <SidebarNavRow key={it.id} icon={it.icon} label={it.label} tooltip={it.tooltip}
            active={it.settings && active==='settings'}
            tweaks={it.tweaks}
            onClick={it.tweaks
              ? ()=>window.postMessage({type:'__activate_edit_mode'},'*')
              : it.settings
                ? ()=>onSettingsOpen&&onSettingsOpen()
                : it.help
                  ? ()=>onHelpOpen&&onHelpOpen()
                  : ()=>window.notify(`${it.label} · coming soon`)}/>
        ))}
        <AccountMenu/>
      </div>
    </aside>
  );
};

// Row for a single configured review in the sidebar list — JUST name + icon
const RunListItem = ({run, selected, onClick}) => {
  const [hover, setHover] = React.useState(false);
  return (
    <button onClick={onClick}
      onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}
      style={{
        display:'flex',alignItems:'center',gap:10,width:'100%',
        padding:'8px 9px',border:0,borderRadius:7,cursor:'pointer',
        background: selected ? 'var(--ux-accent-tint)' : (hover ? 'color-mix(in oklab, var(--ux-fg) 4%, transparent)' : 'transparent'),
        fontFamily:'inherit',textAlign:'left',position:'relative',transition:'all .12s',
      }}>
      {selected && (
        <span style={{
          position:'absolute',left:-4,top:8,bottom:8,width:3,
          background:'var(--ux-accent)',borderRadius:'0 3px 3px 0',
        }}/>
      )}
      <span style={{
        width:24,height:24,borderRadius:6,flexShrink:0,
        background: selected ? 'var(--ux-accent)' : 'var(--ux-panel-bg-alt)',
        color: selected ? '#fff' : 'var(--ux-fg-muted)',
        border: selected ? 'none' : '1px solid var(--ux-border)',
        display:'inline-flex',alignItems:'center',justifyContent:'center',
      }}>
        <UxIcon name={run.type==='url'?'globe':'image'} size={11}/>
      </span>
      <span style={{
        flex:1,minWidth:0,
        fontSize:12.5, fontWeight: selected?700:500,
        color: selected ? 'var(--ux-accent)' : 'var(--ux-fg)',
        whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',
        lineHeight:1.3,
      }}>{run.name}</span>
    </button>
  );
};

// Simple row used for utility (compact, icon + label) — with optional right-side tooltip
// GitHub repo link styled to match SidebarNavRow. URL comes from the shell via ?gh=.
const GithubRow = () => {
  const [hover, setHover] = React.useState(false);
  const gh = new URLSearchParams(window.location.search).get('gh');
  if (!gh) return null;
  return (
    <a href={gh} target="_blank" rel="noopener noreferrer"
       onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}
       style={{
         display:'flex',alignItems:'center',gap:9,width:'100%',
         padding:'6px 10px',borderRadius:7,
         background: hover ? 'color-mix(in oklab, var(--ux-fg) 4%, transparent)' : 'transparent',
         color:'var(--ux-fg-muted)',
         fontSize:12,fontWeight:500,fontFamily:'inherit',
         textAlign:'left',textDecoration:'none',transition:'all .12s',
       }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{flexShrink:0}}>
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2c-3.2.7-3.87-1.36-3.87-1.36-.53-1.34-1.3-1.7-1.3-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.74 1.27 3.41.97.11-.76.41-1.27.74-1.56-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.47.11-3.06 0 0 .97-.31 3.18 1.18.92-.26 1.9-.39 2.88-.39s1.96.13 2.88.39c2.21-1.49 3.18-1.18 3.18-1.18.62 1.59.23 2.77.11 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.7 5.41-5.26 5.69.42.36.79 1.08.79 2.17v3.22c0 .31.21.68.8.56C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5z"/>
      </svg>
      <span style={{flex:1}}>View Source on GitHub</span>
      <UxIcon name="external-link" style={{width:11,height:11,opacity:0.6}}/>
    </a>
  );
};

const SidebarNavRow = ({icon, label, active, live, onClick, tooltip, tweaks}) => {
  const [hover, setHover] = React.useState(false);
  return (
    <span style={{position:'relative',display:'block'}}
      {...(tweaks ? {'data-tweaks-trigger': true} : {})}>
      <button onClick={onClick}
        onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}
        style={{
          display:'flex',alignItems:'center',gap:9,width:'100%',
          padding:'6px 10px',border:0,borderRadius:7,cursor:'pointer',
          background: active ? 'var(--ux-accent-tint)' : (hover ? 'color-mix(in oklab, var(--ux-fg) 4%, transparent)' : 'transparent'),
          color: active ? 'var(--ux-accent)' : 'var(--ux-fg-muted)',
          fontSize:12, fontWeight: active ? 600 : 500, fontFamily:'inherit',
          textAlign:'left',transition:'all .12s',position:'relative',
        }}>
        <span style={{position:'relative',display:'inline-flex'}}>
          <UxIcon name={icon} style={{width:14,height:14}}/>
          {live && (
            <span className="ux-pulse" style={{
              position:'absolute',top:-3,right:-3,
              width:7,height:7,borderRadius:'50%',
              background:'var(--ss-negative-500)',color:'var(--ss-negative-500)',
            }}/>
          )}
        </span>
        <span>{label}</span>
      </button>
      {tooltip && hover && (
        <span style={{
          position:'absolute',left:'calc(100% + 8px)',top:'50%',transform:'translateY(-50%)',
          pointerEvents:'none',zIndex:60,
          background:'#0F141B',color:'#E8EBF0',
          fontFamily:'var(--ss-font-body)',fontSize:11,fontWeight:500,
          padding:'6px 10px',borderRadius:6,whiteSpace:'nowrap',
          boxShadow:'0 6px 20px rgba(0,0,0,0.25)',
          animation:'pinPop .15s cubic-bezier(.34,1.56,.64,1) backwards',
        }}>
          {tooltip}
          <span style={{
            position:'absolute',right:'100%',top:'50%',transform:'translateY(-50%)',
            width:0,height:0,borderTop:'4px solid transparent',borderBottom:'4px solid transparent',
            borderRight:'5px solid #0F141B',
          }}/>
        </span>
      )}
    </span>
  );
};

const UXTopbar = ({title, breadcrumb, subtitle, actions, dark, onNewReview, showNewReview=true, onMobilePreview, onEditConfig, onDeleteRun, isMobileView=false}) => (
  <header style={{
    height:54, flexShrink:0,
    borderBottom:'1px solid var(--ux-border)', background:'var(--ux-panel-bg)',
    display:'flex',alignItems:'center',padding:'0 20px',gap:14,
  }}>
    <div style={{flex:1,minWidth:0}}>
      {breadcrumb && (
        <div style={{fontSize:10.5,color:'var(--ux-fg-muted)',display:'flex',alignItems:'center',gap:5,marginBottom:1}}>
          {breadcrumb.map((b,i)=>(
            <React.Fragment key={i}>
              {i>0 && <UxIcon name="chevron-right" style={{width:10,height:10}}/>}
              <span style={{color: i===breadcrumb.length-1?'var(--ux-fg)':'var(--ux-fg-muted)'}}>{b}</span>
            </React.Fragment>
          ))}
        </div>
      )}
      <div style={{fontSize:15,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.005em',lineHeight:1.2}}>{title}</div>
      {subtitle && <div style={{fontSize:11,color:'var(--ux-fg-muted)',marginTop:1}}>{subtitle}</div>}
    </div>
    {onEditConfig && (
      <button onClick={onEditConfig} style={{
        width:34,height:34,borderRadius:8,border:'1px solid var(--ux-border)',
        background:'var(--ux-panel-bg-alt)',color:'var(--ux-fg)',
        display:'inline-flex',alignItems:'center',justifyContent:'center',cursor:'pointer',
      }} aria-label="Edit configuration" title="Edit configuration">
        <UxIcon name="settings-2" style={{width:14,height:14}}/>
      </button>
    )}
    {onDeleteRun && (
      <button onClick={onDeleteRun} style={{
        width:34,height:34,borderRadius:8,border:'1px solid var(--ux-border)',
        background:'var(--ux-panel-bg-alt)',color:'var(--ux-sev-critical)',
        display:'inline-flex',alignItems:'center',justifyContent:'center',cursor:'pointer',
      }} aria-label="Delete review" title="Delete review">
        <UxIcon name="trash-2" style={{width:14,height:14}}/>
      </button>
    )}
    {onMobilePreview && (
      <button onClick={onMobilePreview} style={{
        width:34,height:34,borderRadius:8,
        border: isMobileView ? '1px solid var(--ux-accent)' : '1px solid var(--ux-border)',
        background: isMobileView ? 'var(--ux-accent-tint)' : 'var(--ux-panel-bg-alt)',
        color: isMobileView ? 'var(--ux-accent)' : 'var(--ux-fg)',
        display:'inline-flex',alignItems:'center',justifyContent:'center',cursor:'pointer',
      }} aria-label={isMobileView?'Switch to desktop view':'Mobile view'} title={isMobileView?'Switch to desktop view':'Mobile view of dashboard'}>
        <UxIcon name={isMobileView?'monitor':'smartphone'} style={{width:14,height:14}}/>
      </button>
    )}
    {actions}
    {showNewReview && onNewReview && (
      <button onClick={onNewReview} style={{
        height:34,padding:'0 14px',borderRadius:8,border:'none',cursor:'pointer',
        background:'var(--ux-accent)',color:'#fff',
        fontWeight:600,fontSize:12.5,fontFamily:'inherit',
        display:'inline-flex',alignItems:'center',gap:6,
        boxShadow:'0 2px 8px color-mix(in oklab, var(--ux-accent) 30%, transparent)',
      }}>
        <UxIcon name="sparkles" style={{width:13,height:13}}/>
        New review
      </button>
    )}
  </header>
);

// Account avatar + popover with Sign out. Single shared user ("Justin Singh"),
// so the menu's only real action is sign out (clears the session cookie).
const AccountMenu = () => {
  const [open, setOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const rootRef = React.useRef(null);

  React.useEffect(() => {
    if (!open) return;
    const onDocClick = (e) => { if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDocClick); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (e) { /* ignore */ }
    // Reload the top frame so the React shell's auth check runs and the login screen appears.
    try { window.top.location.reload(); }
    catch { window.location.reload(); }
  };

  return (
    <div ref={rootRef} style={{position:'relative',display:'flex',alignItems:'center',gap:9,padding:'8px 6px 0'}}>
      <span style={{
        width:28,height:28,borderRadius:'50%',
        background:'rgba(113,86,245,0.20)',color:'#7158F5',
        display:'flex',alignItems:'center',justifyContent:'center',
        fontSize:11,fontWeight:700,flexShrink:0,
      }}>MS</span>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:12,fontWeight:600,color:'var(--ux-fg)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>Murugan Sekar</div>
        <div style={{fontSize:10,color:'var(--ux-fg-muted)'}}>Workspace owner</div>
      </div>
      <button onClick={()=>setOpen(o=>!o)}
        style={{appearance:'none',border:'none',background:'transparent',padding:4,borderRadius:5,cursor:'pointer',color:'var(--ux-fg-muted)',display:'inline-flex'}}
        aria-label="Account menu" aria-expanded={open}>
        <UxIcon name="more-horizontal" style={{width:14,height:14}}/>
      </button>

      {open && (
        <div role="menu" style={{
          position:'absolute', bottom:'calc(100% + 6px)', right:6,
          minWidth:200, padding:6,
          background:'var(--ux-panel-bg)', border:'1px solid var(--ux-border)',
          borderRadius:8, boxShadow:'var(--ux-shadow-lg)', zIndex:50,
        }}>
          <div style={{padding:'6px 10px 8px',borderBottom:'1px solid var(--ux-border)',marginBottom:4}}>
            <div style={{fontSize:11.5,fontWeight:600,color:'var(--ux-fg)'}}>Signed in</div>
            <div style={{fontSize:10.5,color:'var(--ux-fg-muted)',marginTop:1}}>Murugan Sekar</div>
          </div>
          <button role="menuitem" onClick={signOut} disabled={signingOut} style={{
            width:'100%', display:'flex', alignItems:'center', gap:8,
            padding:'7px 10px', borderRadius:5, border:'none', background:'transparent',
            color:'var(--ux-fg)', fontSize:12, fontFamily:'inherit', cursor: signingOut ? 'wait' : 'pointer',
            textAlign:'left',
          }}
            onMouseEnter={(e)=>{ if(!signingOut) e.currentTarget.style.background='var(--ux-panel-bg-alt)'; }}
            onMouseLeave={(e)=>{ e.currentTarget.style.background='transparent'; }}>
            <UxIcon name={signingOut ? 'loader-2' : 'log-out'} style={{width:13,height:13,color:'var(--ux-fg-muted)'}}/>
            <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

Object.assign(window, { UXSidebar, UXTopbar });
