// Tiny global toast helper.  Call `window.notify('message')` from anywhere
// to drop a 2.5s toast in the bottom-right.  Use for stub-action feedback
// in the prototype (Export, Send to Jira, etc).

const NotifyHost = () => {
  const [items, setItems] = React.useState([]);
  React.useEffect(() => {
    window.notify = (text, kind='info') => {
      const id = Math.random().toString(36).slice(2);
      setItems(prev => [...prev, {id, text, kind}]);
      setTimeout(() => {
        setItems(prev => prev.filter(x => x.id !== id));
      }, 2800);
    };
  }, []);

  const kindMeta = {
    info:    { bg:'#0F141B', fg:'#E8EBF0', icon:'info',          accent:'var(--ux-accent)' },
    success: { bg:'#0F141B', fg:'#E8EBF0', icon:'check-circle-2',accent:'var(--ss-positive-500)' },
    warning: { bg:'#0F141B', fg:'#E8EBF0', icon:'alert-triangle',accent:'var(--ss-warning-500)' },
  };

  return (
    <div style={{
      position:'fixed', right:20, bottom:20, zIndex:99999,
      display:'flex', flexDirection:'column', gap:8, pointerEvents:'none',
    }}>
      {items.map(it => {
        const m = kindMeta[it.kind] || kindMeta.info;
        return (
          <div key={it.id} className="ux-pin" style={{
            minWidth:240, maxWidth:380, padding:'10px 14px 10px 12px',
            background:m.bg, color:m.fg, borderRadius:10,
            display:'flex', alignItems:'center', gap:10,
            boxShadow:'0 12px 32px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.05)',
            fontFamily:'var(--ss-font-body)', fontSize:13, lineHeight:1.4,
            pointerEvents:'auto',
          }}>
            <span style={{
              width:24,height:24,borderRadius:'50%',flexShrink:0,
              background:`color-mix(in oklab, ${m.accent} 22%, transparent)`,
              color:m.accent,
              display:'inline-flex',alignItems:'center',justifyContent:'center',
            }}>
              <UxIcon name={m.icon} size={13} stroke={2}/>
            </span>
            <span style={{flex:1}}>{it.text}</span>
          </div>
        );
      })}
    </div>
  );
};

Object.assign(window, { NotifyHost });
