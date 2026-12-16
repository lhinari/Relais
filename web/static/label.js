import { boot, fill, setCss, applyTextStyle } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'tw-root';
const box = document.createElement('div');
box.className = 'tw';
root.append(box);
let cfg = null, state = null, last = '';

function values() {
  const src = cfg.source;
  if (src.startsWith('session_')) {
    const v = state?.session?.[src.slice(8)] ?? 0;
    return { count: v, amount: v };
  }
  if (src === 'top_cheer') return state?.topCheer || null;
  return state?.latest?.[src.replace('latest_', '')] || null;
}

function render() {
  if (!cfg) return;
  const v = state ? values() : null;
  const html = v ? fill(cfg.template, v) : fill(cfg.empty, {});
  if (html === last) return;
  last = html;
  box.innerHTML = html;
  box.classList.remove('swap');
  void box.offsetWidth;
  box.classList.add('swap');
}

boot({
  onSettings(w) {
    cfg = withDefaults('label', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    last = '';
    render();
  },
  onState(st) { state = st; render(); },
});
