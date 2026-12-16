import { boot, fill, esc, setCss, applyTextStyle } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'tw-root';
const box = document.createElement('div');
box.className = 'tw';
box.style.fontVariantNumeric = 'tabular-nums';
root.append(box);
let cfg = null, timer = null, id = null, skew = 0;

const pad = n => String(n).padStart(2, '0');
function format(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

function remaining() {
  if (!timer) return (Number(cfg.minutes) || 0) * 60000;
  return timer.running ? timer.endsAt - (Date.now() + skew) : timer.remaining;
}

function tick() {
  if (!cfg) return;
  const ms = remaining();
  const html = ms <= 0 && timer?.running !== undefined && (timer.running || timer.remaining <= 0) && cfg.endText
    ? esc(cfg.endText)
    : fill(cfg.template, { time: format(ms) }, false);
  if (box.innerHTML !== html) box.innerHTML = html;
}

id = boot({
  onSettings(w) {
    cfg = withDefaults('timer', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    tick();
  },
  onState(st) {
    timer = st.timers?.[id] || null;
    if (st.now) skew = st.now - Date.now();
    tick();
  },
});
setInterval(tick, 250);
