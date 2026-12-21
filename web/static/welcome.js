import { boot, fill, setCss, applyTextStyle, getPeople, nameSet, isDemo } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'welcome';
let cfg = null, known = null, skip = new Set();

// Ceux qui ont déjà parlé pendant la session ne sont pas salués une seconde fois,
// même si la source est rechargée en plein live.
async function remember() { known = new Set((await getPeople()).filter(p => p.messages > 0).map(p => p.name.toLowerCase())); }

boot({
  onSettings(w) {
    cfg = withDefaults('welcome', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    skip = nameSet(cfg.ignore);
    if (!known) { if (isDemo) known = new Set(); else remember(); }
  },
  onEvent(ev) {
    if (ev.kind === 'session_reset') { known = new Set(); return; }
    if (!cfg || !known || ev.kind !== 'chat' || ev.sharedGuest) return;
    const key = (ev.user || '').toLowerCase();
    if (!key || skip.has(key) || (known.has(key) && !isDemo && !ev.welcomeTest)) return;
    known.add(key);
    const el = document.createElement('div');
    el.className = 'tw';
    el.innerHTML = fill(cfg.text, ev);
    if (cfg.anim !== 'none') el.style.animation = `in-${cfg.anim} .5s both`;
    root.append(el);
    while (root.children.length > Math.max(1, Number(cfg.max) || 3)) root.firstChild.remove();
    if (cfg.sound) { const a = new Audio(cfg.sound); a.volume = Math.min(1, (Number(cfg.volume) || 0) / 100); a.play().catch(() => {}); }
    setTimeout(() => { el.style.animation = 'out-fade .4s both'; setTimeout(() => el.remove(), 420); }, Math.max(1, Number(cfg.duration) || 5) * 1000);
  },
});
