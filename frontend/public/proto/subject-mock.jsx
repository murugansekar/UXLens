// SubjectMock — generic placeholder canvas, used when a run doesn't have an
// uploaded/captured screenshot to pin findings to. Product-agnostic on purpose;
// UXLens audits arbitrary URLs and images, so the fallback shouldn't look like
// any specific product.

const SubjectMock = ({scene}) => {
  return (
    <div style={{
      position:'absolute', inset:0,
      background:'var(--ux-panel-bg-alt)',
      display:'flex', alignItems:'center', justifyContent:'center',
      color:'var(--ux-fg-muted)',
      backgroundImage: 'radial-gradient(circle, var(--ux-grid) 1px, transparent 1px)',
      backgroundSize: '16px 16px',
    }}>
      <div style={{
        display:'flex', flexDirection:'column', alignItems:'center', gap:10,
        padding:'24px 28px', borderRadius:12,
        background:'var(--ux-panel-bg)',
        border:'1px dashed var(--ux-border-strong)',
        maxWidth:360, textAlign:'center',
      }}>
        <span style={{
          width:44, height:44, borderRadius:10,
          background:'var(--ux-accent-tint)', color:'var(--ux-accent)',
          display:'inline-flex', alignItems:'center', justifyContent:'center',
        }}>
          <UxIcon name="image" style={{width:22, height:22}}/>
        </span>
        <div style={{fontSize:13, fontWeight:600, color:'var(--ux-fg)'}}>No screenshot yet</div>
        <div style={{fontSize:11.5, color:'var(--ux-fg-muted)', lineHeight:1.45}}>
          Run an audit to capture a screenshot, or upload one via <b>New review → Image review</b>.
        </div>
      </div>
    </div>
  );
};

// Kept for backward-compat with consumers that import it; no longer used.
const SUBJECT_RENDERERS = {};

Object.assign(window, { SubjectMock, SUBJECT_RENDERERS });
