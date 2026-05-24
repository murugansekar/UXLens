// Related tab — other findings on the same scene or in the same category.

const RelatedTab = ({f}) => {
  // Pick up to 4 different findings from the same scene or category.
  const related = FINDINGS.filter(x => x.id!==f.id && (x.category===f.category || x.pin?.scene===f.pin?.scene)).slice(0,4);
  return (
    <div style={{display:'flex',flexDirection:'column',gap:8}}>
      <div style={{fontSize:11,color:'var(--ux-fg-muted)',marginBottom:4}}>
        Findings sharing a scene or category with this one
      </div>
      {related.map(r=>{
        const tok = sevToken(r.severity, document.body.dataset.theme==='dark');
        return (
          <div key={r.id} style={{
            padding:'10px 12px',borderRadius:8,border:'1px solid var(--ux-border)',background:'var(--ux-panel-bg)',
            display:'flex',flexDirection:'column',gap:5,cursor:'pointer',
          }}>
            <div style={{display:'flex',alignItems:'center',gap:6}}>
              <span style={{width:7,height:7,borderRadius:'50%',background:tok.color}}/>
              <span style={{fontSize:9.5,padding:'1px 6px',borderRadius:3,background:tok.bg,color:tok.color,fontWeight:700,letterSpacing:'0.04em',textTransform:'uppercase'}}>{tok.label}</span>
              <span style={{fontSize:10,color:'var(--ux-fg-subtle)',fontFamily:'ui-monospace, SF Mono, monospace'}}>{r.id}</span>
              <div style={{flex:1}}/>
              <UxIcon name="external-link" style={{width:11,height:11,color:'var(--ux-fg-muted)'}}/>
            </div>
            <div style={{fontSize:12.5,fontWeight:600,color:'var(--ux-fg)',lineHeight:1.4}}>{r.title}</div>
          </div>
        );
      })}
    </div>
  );
};
