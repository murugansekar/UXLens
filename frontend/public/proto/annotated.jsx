// AnnotatedScreenshot — renders a subject scene + interactive pin markers.
// Pins reveal a callout when hovered/clicked; the selected pin emits an
// event so parent screens can sync their detail panels.
//
// Props:
//   findings      – array of finding objects (must have pin.{x,y,scene})
//   scene         – which subject scene to render (defaults to first finding's)
//   selectedId    – currently-selected finding id (controlled)
//   onSelect      – callback(id)
//   showPins      – bool (default true)
//   variant       – 'pins' | 'outlines' | 'heatmap'  (annotation style)
//   showShell     – wrap in a Mac-style window chrome (default true)
//   dark          – theme

const Pin = ({n, finding, selected, dim, onClick, dark}) => {
  const tok = sevToken(finding.severity, dark);
  return (
    <button
      onClick={onClick}
      className="ux-pin"
      style={{
        position:'absolute',
        left: `${finding.pin.x}%`, top: `${finding.pin.y}%`,
        transform:`translate(-50%,-50%) ${selected?'scale(1.15)':'scale(1)'}`,
        animationDelay:`${n*60}ms`,
        width: selected ? 30 : 26, height: selected ? 30 : 26,
        borderRadius:'50%',
        background: tok.color,
        color:'#fff',
        border:'2.5px solid #fff',
        boxShadow: selected
          ? `0 0 0 4px ${tok.color}44, 0 8px 20px rgba(0,0,0,0.25)`
          : '0 4px 14px rgba(0,0,0,0.30)',
        opacity: dim && !selected ? 0.4 : 1,
        cursor:'pointer',
        display:'flex',alignItems:'center',justifyContent:'center',
        fontFamily:'DM Sans, system-ui, sans-serif',
        fontSize: 12, fontWeight:700,
        zIndex: selected ? 30 : 20,
        transition:'all .2s cubic-bezier(.4,0,.2,1)',
      }}
      aria-label={`${finding.severity}: ${finding.title}`}
    >
      {finding.severity[0].toUpperCase()}
    </button>
  );
};

const Outline = ({finding, selected, dim, onClick, dark}) => {
  const tok = sevToken(finding.severity, dark);
  // Outline box anchored on pin with a fixed sample size
  const w = 18, h = 6; // % of container
  return (
    <button
      onClick={onClick}
      style={{
        position:'absolute',
        left: `calc(${finding.pin.x}% - ${w/2}%)`,
        top:  `calc(${finding.pin.y}% - ${h/2}%)`,
        width: `${w}%`, height: `${h}%`,
        background: selected ? `${tok.color}1c` : 'transparent',
        border: `2px solid ${tok.color}`,
        borderRadius:6,
        opacity: dim && !selected ? 0.25 : 1,
        cursor:'pointer',
        zIndex: selected ? 30 : 20,
        transition:'all .15s',
      }}
      aria-label={finding.title}
    />
  );
};

const Callout = ({finding, dark, onClose}) => {
  const tok = sevToken(finding.severity, dark);
  return (
    <div style={{
      position:'absolute',
      left:`${finding.pin.x}%`, top:`${finding.pin.y}%`,
      transform: finding.pin.x > 60 ? 'translate(-104%,16px)' : 'translate(16px,16px)',
      width: 280, padding:'12px 14px',
      background: dark ? 'rgba(20,26,34,0.96)' : 'rgba(255,255,255,0.98)',
      backdropFilter:'blur(10px)',
      border: `1px solid ${dark ? '#303846' : '#E4E7EB'}`,
      borderRadius:10,
      boxShadow:'0 16px 40px rgba(15,23,42,0.18)',
      color: dark ? '#E8EBF0' : '#0F172A',
      zIndex: 40, fontFamily:'DM Sans, system-ui, sans-serif',
    }}>
      <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:6}}>
        <span style={{
          display:'inline-flex',alignItems:'center',gap:4,padding:'2px 8px',borderRadius:99,
          background:tok.bg,color:tok.color,fontSize:11,fontWeight:600,
        }}>
          <UxIcon name={tok.icon} style={{width:11,height:11,strokeWidth:2}}/>
          {tok.label}
        </span>
        <span style={{fontSize:10,fontFamily:'ui-monospace,monospace',opacity:.6}}>{finding.id}</span>
        <div style={{flex:1}}/>
        {onClose && (
          <button onClick={onClose} className="ux-icon-btn" style={{appearance:'none',border:'none',background:'transparent',color:'inherit',opacity:.5,cursor:'pointer',padding:2,borderRadius:4}}>
            <UxIcon name="x" style={{width:13,height:13}}/>
          </button>
        )}
      </div>
      <div style={{fontSize:13,fontWeight:600,lineHeight:1.35,marginBottom:6}}>{finding.title}</div>
      <div style={{fontSize:11.5,lineHeight:1.45,color:dark?'#A0A8B5':'#475569'}}>{finding.quote}</div>
      <div style={{
        marginTop:8,paddingTop:8,borderTop:`1px solid ${dark?'#232A35':'#F1F1F1'}`,
        display:'flex',alignItems:'center',gap:6,fontSize:10.5,color:dark?'#A0A8B5':'#64748B',
      }}>
        <UxIcon name="zap" style={{width:11,height:11,color:'var(--ux-accent)'}}/>
        <span><b style={{fontVariantNumeric:'tabular-nums',color:'var(--ux-accent)'}}>{Math.round(finding.confidence*100)}%</b> confidence</span>
        <span style={{margin:'0 2px',opacity:.4}}>·</span>
        <span>{finding.impact}</span>
      </div>
    </div>
  );
};

// Mac-style window shell around the subject
const WindowChrome = ({children, url, dark, device='desktop'}) => (
  <div style={{
    background: dark ? '#0F141B' : '#fff',
    border: `1px solid ${dark ? '#232A35' : '#E4E7EB'}`,
    borderRadius: 12,
    boxShadow:'var(--ux-shadow-md)',
    overflow:'hidden',
    width: '100%', height: '100%',
    display:'flex',flexDirection:'column',
  }}>
    {/* Title bar */}
    <div style={{
      height: 30, flexShrink:0,
      background: dark ? '#161C25' : '#F6F7F9',
      borderBottom: `1px solid ${dark ? '#232A35' : '#E4E7EB'}`,
      display:'flex',alignItems:'center',gap:6,padding:'0 12px',
    }}>
      <span style={{width:11,height:11,borderRadius:'50%',background:'#FF5F57'}}/>
      <span style={{width:11,height:11,borderRadius:'50%',background:'#FEBC2E'}}/>
      <span style={{width:11,height:11,borderRadius:'50%',background:'#28C840'}}/>
      <div style={{
        flex:1,marginLeft:18,
        height:18,borderRadius:5,
        background: dark ? '#0B0F14' : '#fff',
        border:`1px solid ${dark?'#232A35':'#E4E7EB'}`,
        display:'flex',alignItems:'center',gap:6,padding:'0 8px',
        fontSize:10.5,color: dark?'#A0A8B5':'#64748B',fontFamily:'ui-monospace, SF Mono, monospace',
      }}>
        <UxIcon name="lock" style={{width:9,height:9}}/>
        <span style={{flex:1,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{url || 'app.uxlens.com/surveys'}</span>
        <UxIcon name="rotate-cw" style={{width:10,height:10,opacity:.5}}/>
      </div>
      <div style={{display:'flex',gap:4,marginLeft:6}}>
        <UxIcon name="share" style={{width:12,height:12,opacity:.4}}/>
        <UxIcon name="plus" style={{width:12,height:12,opacity:.4}}/>
        <UxIcon name="copy" style={{width:12,height:12,opacity:.4}}/>
      </div>
    </div>
    <div style={{flex:1,minHeight:0,position:'relative'}}>{children}</div>
  </div>
);

const AnnotatedScreenshot = ({
  findings = [], scene, selectedId, onSelect,
  showPins=true, variant='pins', showShell=true, dark=false,
  url, subjectUrl, calloutFor, // subjectUrl = uploaded screenshot to use as canvas
}) => {
  const sceneId = scene || (findings[0]?.pin?.scene) || 'survey-list';
  // When a real uploaded image is used, all findings share that single canvas
  // (the prototype's per-scene partitioning doesn't apply).
  const sceneFindings = subjectUrl ? findings : findings.filter(f => f.pin?.scene === sceneId);
  const [hoverId, setHoverId] = React.useState(null);
  const calloutId = calloutFor || hoverId || selectedId;
  const calloutFinding = sceneFindings.find(f=>f.id===calloutId);

  React.useEffect(()=>{ });

  const inner = (
    <div style={{position:'relative',width:'100%',height:'100%',overflow:'hidden',isolation:'isolate'}}
         onMouseLeave={()=>setHoverId(null)}>
      {subjectUrl
        ? <img src={subjectUrl} alt="" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain',background:'var(--ux-panel-bg-alt)'}}/>
        : <SubjectMock scene={sceneId}/>}
      {/* Pins layer */}
      {showPins && variant !== 'heatmap' && sceneFindings.map((f, i) => (
        <span key={f.id}
              onMouseEnter={()=>setHoverId(f.id)}
              style={{display:'contents'}}>
          {variant === 'outlines'
            ? <Outline finding={f} selected={selectedId===f.id} dim={!!selectedId&&selectedId!==f.id} onClick={()=>onSelect&&onSelect(f.id)} dark={dark}/>
            : <Pin n={i} finding={f} selected={selectedId===f.id} dim={!!selectedId&&selectedId!==f.id} onClick={()=>onSelect&&onSelect(f.id)} dark={dark}/>}
        </span>
      ))}
      {/* Heatmap variant: soft radial gradients at each pin */}
      {showPins && variant === 'heatmap' && (
        <div style={{position:'absolute',inset:0,pointerEvents:'none'}}>
          {sceneFindings.map((f,i)=>{
            const tok = sevToken(f.severity, dark);
            return (
              <div key={f.id} style={{
                position:'absolute',
                left:`calc(${f.pin.x}% - 60px)`, top:`calc(${f.pin.y}% - 60px)`,
                width:120, height:120, borderRadius:'50%',
                background:`radial-gradient(circle, ${tok.color}80 0%, ${tok.color}20 50%, transparent 75%)`,
                mixBlendMode: dark ? 'screen' : 'multiply',
              }}/>
            );
          })}
          {sceneFindings.map((f,i)=>(
            <Pin key={f.id+'-pin'} n={i} finding={f} selected={selectedId===f.id} dim={false}
                 onClick={()=>onSelect&&onSelect(f.id)} dark={dark}/>
          ))}
        </div>
      )}
      {/* Callout */}
      {calloutFinding && showPins && (
        <Callout finding={calloutFinding} dark={dark}
                 onClose={selectedId ? ()=>onSelect&&onSelect(null) : undefined}/>
      )}
    </div>
  );

  if (!showShell) return inner;
  return <WindowChrome dark={dark} url={url}>{inner}</WindowChrome>;
};

Object.assign(window, { AnnotatedScreenshot, WindowChrome });
