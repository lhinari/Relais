import { boot, fill, setCss, applyTextStyle } from './runtime.js';
import { withDefaults } from './defaults.js';
import { glyph } from './glyphs.js';

const root = document.getElementById('root');
let cfg = null, recent = [];
const seen = new Set();
let first = true;

function render() {
  if (!cfg) return;
  root.className = 'elist' + (cfg.direction === 'row' ? ' row' : '');
  const items = recent.filter(ev => cfg.kinds[ev.kind] && !ev.fromBomb).slice(0, Math.max(1, Number(cfg.max) || 5));
  root.replaceChildren(...items.map(ev => {
    const el = document.createElement('div');
    el.className = 'tw';
    el.innerHTML = (cfg.showIcons ? `<span class="ico">${glyph(ev.kind)}</span>` : '') + `<span>${fill(cfg.texts[ev.kind] || '{user}', ev)}</span>`;
    if (!seen.has(ev.id) && !first && cfg.anim !== 'none') el.style.animation = `in-${cfg.anim} .5s both`;
    seen.add(ev.id);
    return el;
  }));
  first = false;
}

boot({
  onSettings(w) {
    cfg = withDefaults('eventlist', w.settings);
    applyTextStyle(cfg.style);
    const r = document.documentElement.style;
    r.setProperty('--dir', cfg.direction === 'row' ? 'row' : 'column');
    r.setProperty('--items', { left: 'flex-start', center: 'center', right: 'flex-end' }[cfg.style.align] || 'flex-start');
    setCss('custom-css', cfg.css);
    render();
  },
  onState(st) {
    recent = st.recent || [];
    render();
  },
});
