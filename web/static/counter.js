import { boot, fill, setCss, applyTextStyle } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'tw-root';
const box = document.createElement('div');
box.className = 'tw';
root.append(box);
let cfg = null, count = 0, id = null, shown = null;

function render() {
  if (!cfg) return;
  box.innerHTML = fill(cfg.template, { count });
  if (shown !== null && shown !== count) {
    box.classList.remove('swap');
    void box.offsetWidth;
    box.classList.add('swap');
  }
  shown = count;
}

id = boot({
  onSettings(w) {
    cfg = withDefaults('counter', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    render();
  },
  onState(st) { count = st.counters?.[id] || 0; render(); },
});
