import { boot, esc, fill, setCss, applyTextStyle, toLines } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'ticker panel';
root.innerHTML = '<div class="belt"></div>';
const belt = root.firstChild;
let cfg = null, state = {}, anim = null, last = '';

/** {follow}, {sub}, {raid}… = dernier pseudo ; {follows}, {subs}, {bits} = totaux de la session. */
function values() {
  const l = state.latest || {}, s = state.session || {};
  return {
    follow: l.follow?.user, sub: l.anysub?.user, raid: l.raid?.user, cheer: l.cheer?.user, tip: l.tip?.user, top: state.topCheer?.user,
    follows: s.follows || 0, subs: s.subs || 0, bits: s.bits || 0, raids: s.raids || 0,
  };
}

function render() {
  if (!cfg) return;
  const v = values();
  // Une phrase dont la valeur n'existe pas encore est laissée de côté.
  const items = toLines(cfg.items).filter(l => [...l.matchAll(/\{(\w+)\}/g)].every(([, k]) => v[k] !== undefined));
  const one = items.map(l => `<span class="it">${fill(l, v)}</span><span class="sep">${esc(cfg.separator)}</span>`).join('');
  const sig = [one, cfg.speed, cfg.style.size, cfg.style.font, cfg.css, innerWidth].join('|');
  if (sig === last) return;
  last = sig;
  anim?.cancel();
  belt.innerHTML = `<div>${one}</div>`;
  const w = belt.firstChild.offsetWidth;
  if (!w) return;
  belt.innerHTML = `<div>${one}</div>`.repeat(Math.ceil(innerWidth / w) + 1);
  anim = belt.animate([{ transform: 'none' }, { transform: `translateX(${-w}px)` }], { duration: (w / Math.max(5, Number(cfg.speed) || 90)) * 1000, iterations: Infinity });
}

boot({
  onSettings(w) {
    cfg = withDefaults('ticker', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    render();
    // La largeur change une fois la police chargée.
    document.fonts.ready.then(() => { last = ''; render(); });
  },
  onState(s) { state = s; render(); },
});
addEventListener('resize', render);
