import { boot, fill, setCss, applyTextStyle, hexA } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'tw-root';
root.innerHTML = '<div class="goal panel"><div class="goal-title"></div><div class="bar"><div class="fill"></div><svg class="ring" viewBox="0 0 120 120"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop class="s1"/><stop class="s2" offset="1"/></linearGradient></defs><circle class="r0" cx="60" cy="60" r="50"/><circle class="r1" cx="60" cy="60" r="50" pathLength="100"/></svg><div class="bar-label"></div></div></div>';
const [goal, title, fillEl, label] = ['.goal', '.goal-title', '.fill', '.bar-label'].map(s => root.querySelector(s));
let cfg = null, current = 0, id = null;

function render() {
  if (!cfg) return;
  const target = Math.max(1, Number(cfg.target) || 1);
  const pct = Math.min(100, (current / target) * 100);
  const vals = { current, target, percent: Math.floor(pct) + ' %', remaining: Math.max(0, target - current) };
  title.innerHTML = fill(cfg.title, vals);
  title.style.display = cfg.title ? '' : 'none';
  label.innerHTML = fill(cfg.format, vals, false);
  fillEl.style.width = pct + '%';
  root.querySelector('.r1').style.strokeDashoffset = 100 - pct;
  goal.classList.toggle('done', current >= target);
}

id = boot({
  onSettings(w) {
    cfg = withDefaults('goal', w.settings);
    applyTextStyle(cfg.style);
    const r = document.documentElement.style;
    r.setProperty('--bar1', cfg.barColor);
    r.setProperty('--bar2', cfg.barColor2);
    r.setProperty('--track', hexA(cfg.trackColor, cfg.trackOpacity));
    r.setProperty('--bar-h', cfg.height + 'px');
    r.setProperty('--bar-r', cfg.barRadius + 'px');
    goal.dataset.shape = cfg.shape;
    setCss('custom-css', cfg.css);
    render();
  },
  onState(st) {
    current = st.goals?.[id] || 0;
    render();
  },
});
