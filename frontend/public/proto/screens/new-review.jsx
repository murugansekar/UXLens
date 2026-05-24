// New Review — setup wizard.
// URL or Image source · agent selection · estimate.

const NewReview = ({onStart, onCancel, editing=false, run=null}) => {
  const [tab, setTab] = React.useState(run?.type === 'image' ? 'image' : 'url');
  const [url, setUrl] = React.useState(run?.type === 'url' ? run.subject : 'app.uxlens.com/surveys');
  const defaultReviewName = React.useMemo(() => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `Review ${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }, []);
  const [name, setName] = React.useState(editing ? (run?.name || '') : defaultReviewName);
  const agentsFromRun = React.useMemo(() => {
    if (!editing || !Array.isArray(run?.agents)) return null;
    const all = ['ux','a11y','perf','resilience','cog','mobile','seo','qa'];
    return Object.fromEntries(all.map(k => [k, run.agents.includes(k)]));
  }, [editing, run]);
  const [agents, setAgents] = React.useState(agentsFromRun || {ux:true,a11y:true,perf:false,resilience:false,cog:false,mobile:false,seo:false,qa:false});
  const [imgDragging, setImgDragging] = React.useState(false);
  // When editing an image-type run that already has an uploaded screenshot,
  // pre-populate the dropzone so the user sees the existing image (and can
  // submit without re-uploading).
  const hasExistingImage = editing && run?.type === 'image' && !!run?.subject_url;
  const [imgUploaded, setImgUploaded] = React.useState(hasExistingImage);
  const [imgFile, setImgFile] = React.useState(
    hasExistingImage ? { name: run.subject || 'image', size: 0, url: run.subject_url } : null
  );
  const [imgUploading, setImgUploading] = React.useState(false);
  const fileInputRef = React.useRef(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState(null);

  const doUpload = async (file) => {
    if (!file) return;
    if (!/^image\//.test(file.type)) { setError('Only image files (PNG / JPEG) are supported.'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('Image must be 10 MB or smaller.'); return; }
    setError(null);
    setImgUploading(true);
    try {
      const res = await window.api.uploadImage(file);
      setImgFile({ name: file.name, size: file.size, url: res.url });
      setImgUploaded(true);
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setImgUploading(false);
    }
  };

  const handleStart = async () => {
    if (submitting) return;
    setError(null);
    const selectedAgents = Object.entries(agents)
      .filter(([k,v]) => v && !isAgentBlocked(k))
      .map(([k]) => k);
    const body = {
      type: tab,
      name: name.trim() || undefined, // backend auto-generates if missing
      subject: tab === 'url' ? url.trim() : (imgFile?.name || ''),
      subject_url: tab === 'image' ? (imgFile?.url || null) : null,
      device: tab === 'url' ? 'Desktop · 1440' : 'Image',
      started_by: 'JS',
      agents: selectedAgents,
    };
    if (!body.subject) { setError('Please provide a URL or upload an image.'); return; }
    if (tab === 'image' && !body.subject_url) {
      // When editing an image-type run, allow keeping the existing image (don't require re-upload).
      if (!editing || !run?.subject_url) { setError('Please upload an image first.'); return; }
      body.subject_url = run.subject_url;
      body.subject = run.subject;
    }
    try {
      setSubmitting(true);
      let result = null;
      if (editing && run?.id) {
        result = window.api ? await window.api.updateRun(run.id, body) : null;
      } else {
        result = window.api ? await window.api.createRun(body) : null;
      }
      onStart && onStart(result);
    } catch(err) {
      console.error(editing ? 'updateRun failed' : 'createRun failed', err);
      setError(err.message || (editing ? 'Failed to save changes' : 'Failed to create review'));
    } finally {
      setSubmitting(false);
    }
  };

  // Agents that require live URL navigation — disabled when source is an image
  const IMAGE_INCOMPATIBLE = {
    perf: 'Needs a live URL to measure Core Web Vitals',
    resilience: 'Needs live navigation to exercise empty / loading / error states',
    seo: 'Needs a live URL to crawl meta, structured data & semantic HTML',
    qa: 'Needs the DOM to generate selectors and automate test cases',
  };
  const isAgentBlocked = (k) => tab==='image' && IMAGE_INCOMPATIBLE[k];

  const totalAgents = Object.entries(agents).filter(([k,v])=>v && !isAgentBlocked(k)).length;
  const estimateMin = tab==='url' ? Math.max(2, totalAgents) : 1;

  return (
    <div style={{flex:1,display:'flex',minHeight:0,overflow:'hidden'}}>
      {/* Left: form */}
      <div style={{flex:1,overflow:'auto',padding:'24px 32px',maxWidth:720}}>
        <div style={{marginBottom:18}}>
          <div style={{fontSize:22,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.01em'}}>{editing ? run?.name || 'Edit review' : 'Configure your review'}</div>
          <div style={{fontSize:13,color:'var(--ux-fg-muted)',marginTop:4}}>{editing ? 'Update what to audit and how to behave. Saving will re-run the review.' : 'Tell UXLens what to audit and how to behave.'}</div>
        </div>

        {/* Review name */}
        <div style={{marginBottom:14}}>
          <Field label="Review name" sub="optional — auto-generated from the target if blank">
            <div style={{
              display:'flex',alignItems:'center',gap:6,height:38,
              background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',borderRadius:8,padding:'0 12px',
            }}>
              <UxIcon name="tag" style={{width:14,height:14,color:'var(--ux-fg-muted)'}}/>
              <input value={name} onChange={e=>setName(e.target.value)}
                placeholder={tab === 'url' ? 'e.g. Survey Builder — pre-release audit' : 'e.g. NPS dashboard mockup v3'}
                maxLength={200}
                style={{flex:1,border:'none',outline:'none',background:'transparent',fontSize:13,color:'var(--ux-fg)',fontFamily:'inherit'}}
              />
            </div>
          </Field>
        </div>

        {/* Source tabs */}
        <div style={{
          display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:18,
        }}>
          {[
            {id:'url',  label:'URL review',   sub:'Live product, browser automation', icon:'globe'},
            {id:'image',label:'Image review', sub:'Screenshot, Figma export, mockup', icon:'image'},
          ].map(t=>(
            <button key={t.id} onClick={()=>setTab(t.id)} style={{
              textAlign:'left',padding:'14px 16px',borderRadius:10,cursor:'pointer',
              border: tab===t.id ? '1.5px solid var(--ux-accent)' : '1px solid var(--ux-border)',
              background: tab===t.id ? 'var(--ux-accent-tint)' : 'var(--ux-panel-bg)',
              boxShadow: tab===t.id ? '0 0 0 4px color-mix(in oklab, var(--ux-accent) 12%, transparent)' : 'none',
              fontFamily:'inherit',color:'var(--ux-fg)',transition:'all .15s',
              display:'flex',gap:12,alignItems:'flex-start',
            }}>
              <span style={{
                width:32,height:32,borderRadius:8,flexShrink:0,
                background: tab===t.id ? 'var(--ux-accent)' : 'var(--ux-panel-bg-alt)',
                color: tab===t.id ? '#fff' : 'var(--ux-fg-muted)',
                display:'inline-flex',alignItems:'center',justifyContent:'center',
              }}>
                <UxIcon name={t.icon} style={{width:16,height:16}}/>
              </span>
              <div style={{minWidth:0}}>
                <div style={{fontWeight:600,fontSize:14}}>{t.label}</div>
                <div style={{fontSize:11,color:'var(--ux-fg-muted)',marginTop:2}}>{t.sub}</div>
              </div>
            </button>
          ))}
        </div>

        {/* URL fields */}
        {tab==='url' && (
          <div style={{marginBottom:14}}>
            <Field label="Target URL">
              {(() => {
                const normalize = (s) => {
                  const v = (s || '').trim();
                  if (!v) return '';
                  if (/^https?:\/\//i.test(v)) return v;
                  return 'https://' + v.replace(/^\/+/, '');
                };
                const normalized = normalize(url);
                const showHint = normalized && normalized.replace(/^https?:\/\//i, '') !== (url || '').replace(/^https?:\/\//i, '');
                return (
                  <>
                    <div style={{
                      display:'flex',alignItems:'center',gap:6,height:38,
                      background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',borderRadius:8,padding:'0 12px',
                    }}>
                      <UxIcon name="globe" style={{width:14,height:14,color:'var(--ux-fg-muted)'}}/>
                      <input value={url} onChange={e=>setUrl(e.target.value)}
                        placeholder="https://example.com or example.com"
                        style={{flex:1,border:'none',outline:'none',background:'transparent',fontFamily:'ui-monospace, SF Mono, monospace',fontSize:13,color:'var(--ux-fg)'}}
                      />
                    </div>
                    {showHint && (
                      <div style={{fontSize:11,color:'var(--ux-fg-muted)',marginTop:5,display:'inline-flex',alignItems:'center',gap:5}}>
                        <UxIcon name="corner-down-right" style={{width:11,height:11}}/>
                        Will navigate to <code style={{fontFamily:'ui-monospace, SF Mono, monospace',color:'var(--ux-fg)'}}>{normalized}</code>
                      </div>
                    )}
                  </>
                );
              })()}
            </Field>
          </div>
        )}

        {/* Image upload */}
        {tab==='image' && (
          <Field label="Upload image">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              style={{display:'none'}}
              onChange={(e)=>{ const f = e.target.files?.[0]; if(f) doUpload(f); e.target.value=''; }}
            />
            <div
              onDragEnter={e=>{e.preventDefault();setImgDragging(true)}}
              onDragOver ={e=>{e.preventDefault()}}
              onDragLeave={e=>setImgDragging(false)}
              onDrop     ={e=>{e.preventDefault();setImgDragging(false); const f=e.dataTransfer.files?.[0]; if(f) doUpload(f);}}
              onClick    ={()=> !imgUploaded && !imgUploading && fileInputRef.current?.click()}
              style={{
                border:`2px dashed ${imgDragging ? 'var(--ux-accent)' : 'var(--ux-border-strong)'}`,
                background: imgDragging ? 'var(--ux-accent-tint)' : 'var(--ux-panel-bg-alt)',
                borderRadius:12, padding:'28px 24px', textAlign:'center', cursor:'pointer',
                transition:'all .15s',
              }}>
              {!imgUploaded ? (
                <>
                  <div style={{
                    width:44,height:44,borderRadius:10,background:'var(--ux-accent-tint)',color:'var(--ux-accent)',
                    display:'inline-flex',alignItems:'center',justifyContent:'center',marginBottom:10,
                  }}>
                    <UxIcon name={imgUploading ? 'loader-2' : 'upload-cloud'} style={{width:22,height:22}}/>
                  </div>
                  <div style={{fontWeight:600,fontSize:14,color:'var(--ux-fg)'}}>{imgUploading ? 'Uploading…' : 'Drop a screenshot here, or click to browse'}</div>
                  <div style={{fontSize:11,color:'var(--ux-fg-muted)',marginTop:4}}>PNG · JPEG · JPG · up to 10 MB</div>
                </>
              ) : (
                <div style={{display:'flex',gap:12,alignItems:'center',justifyContent:'center'}}>
                  <div style={{
                    width:120,height:80,borderRadius:8,background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',
                    display:'flex',alignItems:'center',justifyContent:'center',color:'var(--ux-fg-muted)',flexShrink:0,
                    overflow:'hidden',
                  }}>
                    {imgFile?.url
                      ? <img src={imgFile.url} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                      : <UxIcon name="image" style={{width:22,height:22}}/>}
                  </div>
                  <div style={{textAlign:'left',minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:600,color:'var(--ux-fg)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:240}}>{imgFile?.name || 'image'}</div>
                    <div style={{fontSize:11,color:'var(--ux-fg-muted)',marginTop:2}}>
                      {imgFile?.size ? `${Math.round(imgFile.size/1024)} KB · uploaded` : 'uploaded'}
                    </div>
                  </div>
                  <button onClick={(e)=>{e.stopPropagation();setImgUploaded(false);setImgFile(null);}} className="ux-icon-btn" style={{
                    appearance:'none',border:'1px solid var(--ux-border)',background:'var(--ux-panel-bg)',
                    width:28,height:28,borderRadius:6,cursor:'pointer',color:'var(--ux-fg-muted)',
                    display:'inline-flex',alignItems:'center',justifyContent:'center',flexShrink:0,
                  }} aria-label="Remove image">
                    <UxIcon name="x" style={{width:13,height:13}}/>
                  </button>
                </div>
              )}
            </div>
          </Field>
        )}

        {/* Agents */}
        <Field label="AI agents to run" sub={`${totalAgents} active${tab==='image' ? ' on image' : ''}`}>
          <div style={{display:'grid',gridTemplateColumns:'repeat(2,1fr)',gap:6}}>
            {Object.entries(AGENT_META).filter(([k])=>k!=='system').map(([k,meta])=>(
              <AgentRow key={k} meta={meta} on={agents[k]}
                disabled={!!isAgentBlocked(k)}
                disabledReason={isAgentBlocked(k)}
                onToggle={()=>setAgents({...agents,[k]:!agents[k]})}/>
            ))}
          </div>
        </Field>

        {/* Footer */}
        <div style={{
          display:'flex',alignItems:'center',gap:12,marginTop:30,paddingTop:18,borderTop:'1px solid var(--ux-border)',
        }}>
          {error && (
            <span style={{fontSize:12, color:'var(--ux-sev-critical)', marginRight:8}}>
              {error}
            </span>
          )}
          <div style={{flex:1}}/>
          <button onClick={handleStart} disabled={submitting} style={{
            height:38,padding:'0 18px',borderRadius:8,border:'none',
            cursor: submitting ? 'wait' : 'pointer',
            opacity: submitting ? 0.7 : 1,
            background:'var(--ux-accent)',color:'#fff',fontWeight:700,fontSize:13,fontFamily:'inherit',
            display:'inline-flex',alignItems:'center',gap:7,boxShadow:'0 4px 12px rgba(0,130,141,0.25)',
          }}>
            <UxIcon name={submitting ? 'loader-2' : 'play'} style={{width:13,height:13,fill:'currentColor'}}/>
            {submitting ? 'Starting…' : (editing ? 'Save & re-run' : 'Start review')}
          </button>
        </div>
      </div>

    </div>
  );
};

const Field = ({label, sub, trailing, children}) => (
  <div style={{marginBottom:18}}>
    <div style={{display:'flex',alignItems:'baseline',gap:8,marginBottom:6}}>
      <label style={{fontSize:12,fontWeight:600,color:'var(--ux-fg)'}}>{label}</label>
      {sub && <span style={{fontSize:11,color:'var(--ux-fg-muted)'}}>· {sub}</span>}
      <div style={{flex:1}}/>
      {trailing}
    </div>
    {children}
  </div>
);
const FieldInput = ({icon, placeholder, value, type='text'}) => (
  <div style={{
    display:'flex',alignItems:'center',gap:6,height:38,
    background:'var(--ux-panel-bg)',border:'1px solid var(--ux-border)',borderRadius:8,padding:'0 12px',
  }}>
    {icon && <UxIcon name={icon} style={{width:13,height:13,color:'var(--ux-fg-muted)'}}/>}
    <input placeholder={placeholder} defaultValue={value} type={type}
      style={{flex:1,border:'none',outline:'none',background:'transparent',fontFamily:'inherit',fontSize:13,color:'var(--ux-fg)'}}/>
  </div>
);
const SelectableCard = ({icon, label, sub, selected, onClick}) => (
  <button onClick={onClick} style={{
    padding:'10px 12px',borderRadius:8,cursor:'pointer',
    border: selected ? '1.5px solid var(--ux-accent)' : '1px solid var(--ux-border)',
    background: selected ? 'var(--ux-accent-tint)' : 'var(--ux-panel-bg)',
    fontFamily:'inherit',color:'var(--ux-fg)',textAlign:'left',
    display:'flex',flexDirection:'column',gap:3,
  }}>
    <span style={{display:'inline-flex',alignItems:'center',gap:7,fontWeight:600,fontSize:13}}>
      <UxIcon name={icon} style={{width:13,height:13,color: selected ? 'var(--ux-accent)' : 'var(--ux-fg-muted)'}}/>
      {label}
    </span>
    <span style={{fontSize:11,color:'var(--ux-fg-muted)',marginLeft:20}}>{sub}</span>
  </button>
);
const AgentRow = ({meta, on, onToggle, disabled, disabledReason}) => {
  const [hover, setHover] = React.useState(false);
  const effectivelyOn = on && !disabled;
  return (
    <span style={{position:'relative',display:'block'}}
      onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}>
      <button onClick={disabled?undefined:onToggle} disabled={disabled} style={{
        display:'flex',alignItems:'center',gap:10,padding:'10px 12px',width:'100%',
        border:'1px solid var(--ux-border)',borderRadius:8,
        background: effectivelyOn ? 'var(--ux-panel-bg)' : 'var(--ux-panel-bg-alt)',
        cursor: disabled ? 'not-allowed' : 'pointer', fontFamily:'inherit',color:'var(--ux-fg)',textAlign:'left',
        opacity: disabled ? 0.5 : (on ? 1 : 0.6),
      }}>
        <span style={{
          width:26,height:26,borderRadius:6,flexShrink:0,
          background: `color-mix(in oklab, ${meta.color} 18%, transparent)`, color: meta.color,
          display:'inline-flex',alignItems:'center',justifyContent:'center',
        }}>
          <UxIcon name={meta.icon} style={{width:13,height:13,strokeWidth:2}}/>
        </span>
        <span style={{flex:1,fontSize:12.5,fontWeight:600,display:'inline-flex',alignItems:'center',gap:5}}>
          {meta.label}
          {disabled && <UxIcon name="lock" style={{width:11,height:11,color:'var(--ux-fg-muted)'}}/>}
        </span>
        <span style={{
          width:32,height:18,borderRadius:99,padding:1,
          background: effectivelyOn ? 'var(--ux-accent)' : 'var(--ux-border-strong)',
          display:'inline-flex',alignItems:'center',transition:'background .15s',
        }}>
          <span style={{width:16,height:16,borderRadius:'50%',background:'#fff',transform:`translateX(${effectivelyOn?14:0}px)`,transition:'transform .15s'}}/>
        </span>
      </button>
      {disabled && disabledReason && hover && (
        <span style={{
          position:'absolute',bottom:'calc(100% + 6px)',left:'50%',transform:'translateX(-50%)',
          pointerEvents:'none',zIndex:60,
          background:'#0F141B',color:'#E8EBF0',
          fontSize:11,fontWeight:500,fontFamily:'var(--ss-font-body)',
          padding:'6px 10px',borderRadius:6,whiteSpace:'nowrap',
          boxShadow:'0 6px 20px rgba(0,0,0,0.25)',
        }}>
          {disabledReason}
          <span style={{
            position:'absolute',top:'100%',left:'50%',transform:'translateX(-50%)',
            width:0,height:0,borderLeft:'4px solid transparent',borderRight:'4px solid transparent',
            borderTop:'5px solid #0F141B',
          }}/>
        </span>
      )}
    </span>
  );
};

Object.assign(window, { NewReview });
