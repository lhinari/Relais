import { boot, fill, setCss, applyTextStyle } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'tw-root';
const box = document.createElement('div');
box.className = 'tw';
box.style.fontVariantNumeric = 'tabular-nums';
root.append(box);
let cfg = null, since = 0, skew = 0, last = null;
const pad = n => String(n).padStart(2, '0');

function values() {
  const d = new Date();
  const date = d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
  if (cfg.mode === 'date') return { time: date, date };
  if (cfg.mode === 'uptime') {
    if (!since) return null;
    const s = Math.max(0, Math.floor((Date.now() + skew - since) / 1000));
    const t = `${Math.floor(s / 3600)}:${pad(Math.floor((s % 3600) / 60))}`;
    return { time: cfg.seconds ? `${t}:${pad(s % 60)}` : t, date };
  }
  const h = d.getHours();
  let time = `${cfg.hour12 ? h % 12 || 12 : pad(h)}:${pad(d.getMinutes())}`;
  if (cfg.seconds) time += ':' + pad(d.getSeconds());
  if (cfg.hour12) time += h < 12 ? ' AM' : ' PM';
  return { time, date };
}

function tick() {
  if (!cfg) return;
  const v = values();
  const html = v ? fill(cfg.template, v, false) : fill(cfg.offline, {});
  if (html !== last) box.innerHTML = last = html;
}

boot({
  onSettings(w) {
    cfg = withDefaults('clock', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    tick();
  },
  onState(s) { since = s.liveSince || 0; if (s.now) skew = s.now - Date.now(); tick(); },
});
setInterval(tick, 250);
