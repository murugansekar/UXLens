// Test tab — generated functional test + Playwright scaffold + edge cases.

const TestTab = ({f}) => {
  const owningRun = RUNS.find(r => r.id === (f?.run_id || HERO_RUN?.id)) || HERO_RUN;
  const targetUrl = owningRun?.subject || 'https://example.com';
  const componentSelector = f.component
    ? f.component.split(/[.\s·]/)[0]
    : (f.category === 'accessibility' ? '[role]' : 'main');
  const testTitle = (f.test || f.title || '').split(/[.,]/)[0].toLowerCase() || 'finding behaves correctly';
  const tcId = `TC-${(f.id || 'X').replace(/^F-/, '')}-A`;

  return (
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      <SectionLabel icon="check-square" iconColor="#7158F5" label="Functional test"/>
      {f.test ? (
        <div style={{padding:'12px 14px',borderRadius:8,border:'1px solid var(--ux-border)',background:'var(--ux-panel-bg-alt)'}}>
          <div style={{fontSize:10.5,color:'var(--ux-fg-muted)',marginBottom:5,fontFamily:'ui-monospace, SF Mono, monospace'}}>{tcId}</div>
          <div style={{fontSize:13,color:'var(--ux-fg)',lineHeight:1.5}}>{f.test}</div>
        </div>
      ) : (
        <ComingSoonCard
          title="Functional test"
          body="The AI didn't generate a verification step for this finding. Re-running the audit usually produces one."/>
      )}

      <SectionLabel icon="zap" iconColor="var(--ux-accent)" label="Playwright snippet"/>
      <pre style={{
        margin:0,padding:'12px 14px',borderRadius:8,
        background:'#0F141B',color:'#E8EBF0',
        border:'1px solid var(--ux-border)',
        fontFamily:'ui-monospace, SF Mono, monospace',fontSize:11.5,lineHeight:1.55,
        overflow:'auto',
      }}>{`test('${testTitle}', async ({ page }) => {
  await page.goto('${targetUrl}');
  // ${f.category === 'accessibility' ? 'a11y' : 'ux'} check
  const el = page.locator('${componentSelector}');
  await expect(el).${f.severity === 'critical' ? 'toHaveAttribute' : 'toBeVisible'}(...);
});`}</pre>
      <div style={{fontSize:10.5,color:'var(--ux-fg-subtle)',marginTop:-6,marginLeft:2}}>Scaffolded from the finding — adapt selectors and assertions for your project.</div>

      <SectionLabel icon="list-checks" iconColor="var(--ss-warning-500)" label="Edge cases to verify"/>
      <ul style={{margin:0,padding:'0 0 0 18px',color:'var(--ux-fg)',fontSize:12.5,lineHeight:1.6}}>
        <li>Keyboard-only navigation reaches and activates the affected element</li>
        <li>Screen reader announces correct role and accessible name</li>
        <li>Touch target ≥ 44×44 on mobile devices</li>
        <li>Behavior consistent across light and dark mode</li>
      </ul>
    </div>
  );
};
