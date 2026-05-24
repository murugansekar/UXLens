// Settings — configure Jira + Bitbucket credentials.
// Jira is functional (used by /api/findings/:id/jira).
// Bitbucket credentials are stored but no PR flow exists yet.

const Settings = ({onBack}) => {
  return (
    <div style={{flex:1,overflow:'auto',padding:'24px 32px',maxWidth:760}}>
      <div style={{marginBottom:18}}>
        <div style={{fontSize:22,fontWeight:700,color:'var(--ux-fg)',letterSpacing:'-0.01em'}}>Settings</div>
        <div style={{fontSize:13,color:'var(--ux-fg-muted)',marginTop:4}}>Connect Jira and Bitbucket so UXLens can create tickets and link findings to code.</div>
      </div>

      <JiraConfigCard/>
      <BitbucketConfigCard/>
    </div>
  );
};

// ─── Jira ─────────────────────────────────────────────────────────────
const JiraConfigCard = () => {
  const [form, setForm] = React.useState({ baseUrl:'', email:'', apiToken:'', projectKey:'', issueType:'Task' });
  const [enabled, setEnabled] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [updatedAt, setUpdatedAt] = React.useState(null);
  const [msg, setMsg] = React.useState(null);

  React.useEffect(() => {
    if (!window.api) return;
    window.api.getIntegration('jira').then((d) => {
      setForm((f) => ({ ...f, ...(d.config || {}) }));
      setEnabled(!!d.enabled);
      setUpdatedAt(d.updated_at || null);
    }).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  const update = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setSaving(true); setMsg(null);
    try {
      const res = await window.api.saveIntegration('jira', { config: form, enabled: true });
      setEnabled(true);
      setUpdatedAt(res.updated_at);
      setForm((f) => ({ ...f, ...(res.config || {}) }));
      setMsg({ kind:'ok', text:'Jira credentials saved.' });
    } catch (err) {
      setMsg({ kind:'err', text: err.message || 'Save failed' });
    } finally { setSaving(false); }
  };

  const disable = async () => {
    setSaving(true); setMsg(null);
    try {
      const res = await window.api.saveIntegration('jira', { config: form, enabled: false });
      setEnabled(false);
      setUpdatedAt(res.updated_at);
      setMsg({ kind:'ok', text:'Jira disabled. Credentials retained.' });
    } catch (err) {
      setMsg({ kind:'err', text: err.message || 'Disable failed' });
    } finally { setSaving(false); }
  };

  return (
    <div style={cardStyle}>
      <div style={cardHeaderStyle}>
        <div style={cardIconStyle('#0052CC')}>
          <UxIcon name="check-square" style={{width:18,height:18}}/>
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:15,fontWeight:700,color:'var(--ux-fg)'}}>Jira</div>
          <div style={{fontSize:11.5,color:'var(--ux-fg-muted)',marginTop:2}}>Create issues from findings directly in your project.</div>
        </div>
        <StatusPill ok={enabled} okLabel="Configured" offLabel="Not configured"/>
      </div>

      {loading ? <div style={{padding:'14px 18px',fontSize:12,color:'var(--ux-fg-muted)'}}>Loading…</div> : (
        <div style={{padding:'14px 18px',display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          <Field label="Base URL" hint="e.g. https://your-co.atlassian.net">
            <Input value={form.baseUrl||''} onChange={update('baseUrl')} placeholder="https://your-co.atlassian.net"/>
          </Field>
          <Field label="Email">
            <Input value={form.email||''} onChange={update('email')} placeholder="you@company.com" type="email"/>
          </Field>
          <Field label="API token" hint="id.atlassian.com → Security → API tokens">
            <Input value={form.apiToken||''} onChange={update('apiToken')} placeholder="ATATT…" type="password"/>
          </Field>
          <Field label="Project key" hint="ALL CAPS, e.g. UXLENS">
            <Input value={form.projectKey||''} onChange={update('projectKey')} placeholder="UXLENS"/>
          </Field>
          <Field label="Issue type" hint="Must exist in the project">
            <select value={form.issueType||'Task'} onChange={update('issueType')} style={selectStyle}>
              <option>Task</option><option>Bug</option><option>Story</option>
            </select>
          </Field>
        </div>
      )}

      <div style={cardFooterStyle}>
        {msg && <span style={{fontSize:11.5,color: msg.kind==='ok' ? 'var(--ss-positive-500)' : 'var(--ux-sev-critical)'}}>{msg.text}</span>}
        {updatedAt && <span style={{fontSize:11,color:'var(--ux-fg-subtle)'}}>Updated {new Date(updatedAt).toLocaleString()}</span>}
        <div style={{flex:1}}/>
        {enabled && <button onClick={disable} disabled={saving} style={ghostBtn}>Disable</button>}
        <button onClick={save} disabled={saving} style={primaryBtn}>{saving ? 'Saving…' : 'Save'}</button>
      </div>
    </div>
  );
};

// ─── Bitbucket ────────────────────────────────────────────────────────
const BitbucketConfigCard = () => {
  const [form, setForm] = React.useState({ workspace:'', repoSlug:'', username:'', appPassword:'', defaultBranch:'main' });
  const [enabled, setEnabled] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [updatedAt, setUpdatedAt] = React.useState(null);
  const [msg, setMsg] = React.useState(null);

  React.useEffect(() => {
    if (!window.api) return;
    window.api.getIntegration('bitbucket').then((d) => {
      setForm((f) => ({ ...f, ...(d.config || {}) }));
      setEnabled(!!d.enabled);
      setUpdatedAt(d.updated_at || null);
    }).catch(()=>{}).finally(()=>setLoading(false));
  }, []);

  const update = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setSaving(true); setMsg(null);
    try {
      const res = await window.api.saveIntegration('bitbucket', { config: form, enabled: true });
      setEnabled(true);
      setUpdatedAt(res.updated_at);
      setForm((f) => ({ ...f, ...(res.config || {}) }));
      setMsg({ kind:'ok', text:'Bitbucket credentials saved. PR creation is not yet wired.' });
    } catch (err) {
      setMsg({ kind:'err', text: err.message || 'Save failed' });
    } finally { setSaving(false); }
  };

  return (
    <div style={cardStyle}>
      <div style={cardHeaderStyle}>
        <div style={cardIconStyle('#2684FF')}>
          <UxIcon name="git-branch" style={{width:18,height:18}}/>
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:15,fontWeight:700,color:'var(--ux-fg)'}}>Bitbucket</div>
          <div style={{fontSize:11.5,color:'var(--ux-fg-muted)',marginTop:2}}>Credentials are stored. Auto-PR creation isn't wired yet.</div>
        </div>
        <StatusPill ok={enabled} okLabel="Saved" offLabel="Not configured"/>
      </div>

      {loading ? <div style={{padding:'14px 18px',fontSize:12,color:'var(--ux-fg-muted)'}}>Loading…</div> : (
        <div style={{padding:'14px 18px',display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
          <Field label="Workspace">
            <Input value={form.workspace||''} onChange={update('workspace')} placeholder="your-workspace"/>
          </Field>
          <Field label="Repo slug">
            <Input value={form.repoSlug||''} onChange={update('repoSlug')} placeholder="uxlens-web"/>
          </Field>
          <Field label="Username">
            <Input value={form.username||''} onChange={update('username')} placeholder="you"/>
          </Field>
          <Field label="App password" hint="bitbucket.org → Personal settings → App passwords">
            <Input value={form.appPassword||''} onChange={update('appPassword')} placeholder="ATBB…" type="password"/>
          </Field>
          <Field label="Default branch">
            <Input value={form.defaultBranch||''} onChange={update('defaultBranch')} placeholder="main"/>
          </Field>
        </div>
      )}

      <div style={cardFooterStyle}>
        {msg && <span style={{fontSize:11.5,color: msg.kind==='ok' ? 'var(--ss-positive-500)' : 'var(--ux-sev-critical)'}}>{msg.text}</span>}
        {updatedAt && <span style={{fontSize:11,color:'var(--ux-fg-subtle)'}}>Updated {new Date(updatedAt).toLocaleString()}</span>}
        <div style={{flex:1}}/>
        <button onClick={save} disabled={saving} style={primaryBtn}>{saving ? 'Saving…' : 'Save'}</button>
      </div>
    </div>
  );
};

// ─── Small primitives ────────────────────────────────────────────────
const cardStyle = {
  background:'var(--ux-panel-bg)', border:'1px solid var(--ux-border)',
  borderRadius:12, marginBottom:18, overflow:'hidden',
};
const cardHeaderStyle = {
  display:'flex', alignItems:'center', gap:12,
  padding:'14px 18px', borderBottom:'1px solid var(--ux-border)',
};
const cardIconStyle = (color) => ({
  width:36, height:36, borderRadius:8, flexShrink:0,
  background:`color-mix(in oklab, ${color} 14%, transparent)`, color,
  display:'inline-flex', alignItems:'center', justifyContent:'center',
});
const cardFooterStyle = {
  display:'flex', alignItems:'center', gap:10,
  padding:'10px 18px', borderTop:'1px solid var(--ux-border)',
  background:'var(--ux-panel-bg-alt)',
};
const inputBase = {
  width:'100%', height:34, padding:'0 10px', borderRadius:7,
  border:'1px solid var(--ux-border)', background:'var(--ux-panel-bg)',
  color:'var(--ux-fg)', fontSize:12.5, fontFamily:'inherit', outline:'none',
};
const selectStyle = { ...inputBase, cursor:'pointer' };
const primaryBtn = {
  height:34, padding:'0 14px', borderRadius:7, border:'none',
  background:'var(--ux-accent)', color:'#fff', fontWeight:600, fontSize:12, fontFamily:'inherit', cursor:'pointer',
};
const ghostBtn = {
  height:34, padding:'0 14px', borderRadius:7,
  border:'1px solid var(--ux-border)', background:'var(--ux-panel-bg)',
  color:'var(--ux-fg)', fontWeight:600, fontSize:12, fontFamily:'inherit', cursor:'pointer',
};

const Input = ({type='text', ...rest}) => (
  <input type={type} {...rest} style={inputBase}/>
);
const Field = ({label, hint, children}) => (
  <div style={{display:'flex',flexDirection:'column',gap:5}}>
    <label style={{fontSize:11.5,fontWeight:600,color:'var(--ux-fg)'}}>{label}</label>
    {children}
    {hint && <div style={{fontSize:10.5,color:'var(--ux-fg-subtle)'}}>{hint}</div>}
  </div>
);
const StatusPill = ({ok, okLabel, offLabel}) => (
  <span style={{
    display:'inline-flex',alignItems:'center',gap:5,
    padding:'3px 9px',borderRadius:99,fontSize:10.5,fontWeight:600,
    background: ok ? 'color-mix(in oklab, var(--ss-positive-500) 14%, transparent)' : 'var(--ux-panel-bg-alt)',
    color: ok ? 'var(--ss-positive-500)' : 'var(--ux-fg-muted)',
    border: ok ? '1px solid color-mix(in oklab, var(--ss-positive-500) 30%, transparent)' : '1px solid var(--ux-border)',
  }}>
    <span style={{width:6,height:6,borderRadius:'50%',background:'currentColor'}}/>
    {ok ? okLabel : offLabel}
  </span>
);

window.Settings = Settings;
