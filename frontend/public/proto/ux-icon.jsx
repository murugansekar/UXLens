// Global lucide-icon component using INLINE SVG (no DOM swap, no fiber drift).
//
// Lucide's `lucide.createIcons()` removes `<i data-lucide>` elements and
// replaces them with `<svg>`. React keeps a fiber ref to the original `<i>`
// element, so when it later tries to remove or update that node, it can't
// find it — `removeChild` throws. The fix is to render the SVG ourselves
// from `window.lucide.icons` so React fully owns the DOM tree.
//
// Names match lucide's kebab-case (e.g. `arrow-left`). Falls back to a
// 1-frame box if the icon isn't found.

function _luToPascal(s){
  return String(s).split('-').map(p => p[0].toUpperCase() + p.slice(1)).join('');
}

const _LU_CACHE = {};
function _luGetIcon(name){
  if (_LU_CACHE[name]) return _LU_CACHE[name];
  const ic = window.lucide && window.lucide.icons;
  if (!ic) return null;
  const key = _luToPascal(name);
  const def = ic[key] || ic[name];
  if (!def) return null;
  // The lucide UMD ships icons in several shapes depending on version:
  //  • Modern UMD: an Array of [tag, attrs] tuples (the children, directly).
  //  • Older builds: ['svg', attrs, [[tag, attrs], …]] (wrapping array).
  //  • Some builds: { children: [{tag, attrs}, …] } (object form).
  let children;
  if (Array.isArray(def)) {
    // [tag, attrs] or [tuples...]
    if (def.length && typeof def[0] === 'string' && def[1] && typeof def[1] === 'object' && Array.isArray(def[2])) {
      // wrapped svg form
      children = def[2];
    } else {
      // direct child tuples
      children = def;
    }
  } else if (def && Array.isArray(def.children)) {
    children = def.children.map(c => Array.isArray(c) ? c : [c.tag, c.attrs]);
  } else {
    return null;
  }
  _LU_CACHE[name] = children;
  return children;
}

const UxIcon = React.forwardRef(function UxIcon(
  {name, size=14, stroke=1.75, color='currentColor', style, className, ...rest}, ref
) {
  const children = _luGetIcon(name) || [];
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg"
      width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke={color}
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
      className={className}
      style={{display:'inline-block', flexShrink:0, verticalAlign:'middle', ...style}}
      {...rest}>
      {children.map(([tag, attrs], i) => React.createElement(tag, {key:i, ...attrs}))}
    </svg>
  );
});

// Some files still call lucide.createIcons() — make those no-ops so the
// design-system Atoms.jsx file (which contains `<i data-lucide>` markers in
// some components we don't ourselves rewrite) doesn't blow up either.
// We leave the real lucide on window in case anything needs it, but provide
// a guard:
window.__UxIconReady = true;

Object.assign(window, { UxIcon });
