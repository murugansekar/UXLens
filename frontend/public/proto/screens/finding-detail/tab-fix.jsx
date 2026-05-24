// Fix tab — suggested fix prose + code patch + affected component + Open PR stub.

const FixTab = ({f}) => (
  <div style={{display:'flex',flexDirection:'column',gap:14}}>
    <div>
      <SectionLabel icon="wrench" iconColor="var(--ss-positive-500)" label="Suggested fix"/>
      {f.fix
        ? <div style={{fontSize:13,lineHeight:1.55,color:'var(--ux-fg)'}}>{f.fix}</div>
        : <ComingSoonCard title="Suggested fix" body="No fix recommendation was generated for this finding. Re-run the audit to try again."/>}
    </div>

    {f.code ? (
      <div>
        <SectionLabel icon="code-2" iconColor="var(--ux-accent)" label="Code patch"/>
        <div style={{
          borderRadius:8,overflow:'hidden',border:'1px solid var(--ux-border)',background:'#0F141B',
        }}>
          <div style={{
            padding:'6px 12px',display:'flex',alignItems:'center',gap:6,
            background:'rgba(255,255,255,0.04)',borderBottom:'1px solid rgba(255,255,255,0.06)',
          }}>
            <span style={{fontSize:10,fontFamily:'ui-monospace, SF Mono, monospace',color:'#A0A8B5'}}>{f.component || 'patch'}</span>
            <div style={{flex:1}}/>
            <span style={{fontSize:9.5,color:'#A0A8B5'}}>diff</span>
            <button onClick={async ()=>{
              try {
                await navigator.clipboard.writeText(f.code || '');
                window.notify('Code patch copied', 'success');
              } catch (e) { window.notify('Copy failed — your browser may not allow clipboard access'); }
            }} title="Copy code" style={{
              appearance:'none',border:'none',background:'transparent',padding:2,borderRadius:4,
              cursor:'pointer',color:'#A0A8B5',display:'inline-flex',alignItems:'center',
            }}>
              <UxIcon name="copy" style={{width:11,height:11}}/>
            </button>
          </div>
          <pre style={{
            margin:0,padding:'10px 12px',fontFamily:'ui-monospace, SF Mono, monospace',
            fontSize:11.5,lineHeight:1.5,color:'#E8EBF0',overflow:'auto',
          }}>{f.code}</pre>
        </div>
      </div>
    ) : (
      <div>
        <SectionLabel icon="code-2" iconColor="var(--ux-accent)" label="Code patch"/>
        <ComingSoonCard title="Code patch" body="Auto-generated diff isn't wired yet. You'll see one here once the AI proposes a concrete change."/>
      </div>
    )}

    {f.component && (
      <div>
        <SectionLabel icon="package" iconColor="#F59E0B" label="Affected component"/>
        <div style={{display:'flex',alignItems:'center',gap:8,padding:'7px 10px',borderRadius:6,
          background:'var(--ux-panel-bg-alt)',border:'1px solid var(--ux-border)',
          fontFamily:'ui-monospace, SF Mono, monospace',fontSize:11.5,color:'var(--ux-fg)',
        }}>
          <UxIcon name="file-code" style={{width:11,height:11,color:'var(--ux-fg-muted)'}}/>
          {f.component}
        </div>
      </div>
    )}

    <button onClick={()=>window.notify('Not connected with Bitbucket')} style={{
      height:38,borderRadius:8,border:'none',cursor:'pointer',
      background:'var(--ss-positive-500)',color:'#fff',fontWeight:700,fontSize:13,fontFamily:'inherit',
      display:'inline-flex',alignItems:'center',justifyContent:'center',gap:6,
    }}>
      <UxIcon name="git-pull-request" style={{width:13,height:13}}/>
      Open PR with fix
    </button>
  </div>
);
