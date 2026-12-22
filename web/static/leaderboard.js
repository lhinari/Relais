import { boot, esc, setCss, applyTextStyle, getPeople, nameSet } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'tw-root';
const box = document.createElement('div');
box.className = 'panel board';
root.append(box);
const rows = new Map(); // pseudo → élément
let cfg = null, busy = false;

async function refresh() {
  if (!cfg || busy) return;
  busy = true;
  const people = await getPeople();
  busy = false;
  const skip = nameSet(cfg.ignore), key = cfg.metric;
  const top = people.filter(p => p[key] > 0 && p.role !== 'broadcaster' && !skip.has(p.name.toLowerCase()))
    .sort((a, b) => b[key] - a[key] || a.name.localeCompare(b.name)).slice(0, Math.max(1, Number(cfg.max) || 5));
  const list = box.querySelector('ol');
  box.querySelector('.none').hidden = top.length > 0;
  const before = new Map([...rows].map(([n, el]) => [n, el.offsetTop]));
  for (const [n, el] of rows) if (!top.some(p => p.name === n)) { el.remove(); rows.delete(n); }
  top.forEach((p, i) => {
    let el = rows.get(p.name);
    if (!el) {
      el = document.createElement('li');
      el.innerHTML = '<b class="rank"></b><span class="who"></span><span class="val"></span><i class="meter"></i>';
      rows.set(p.name, el);
    }
    el.dataset.rank = i + 1;
    el.querySelector('.rank').textContent = i + 1;
    el.querySelector('.who').innerHTML = esc(p.name);
    el.querySelector('.val').textContent = p[key].toLocaleString(undefined, { maximumFractionDigits: 2 });
    el.querySelector('.meter').style.width = (p[key] / top[0][key]) * 100 + '%';
    if (list.children[i] !== el) list.insertBefore(el, list.children[i] || null);
  });
  // Les lignes glissent jusqu'à leur nouvelle place.
  top.forEach((p, i) => {
    const el = rows.get(p.name), old = before.get(p.name);
    if (old === undefined) el.animate([{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: i * 50, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' });
    else if (old !== el.offsetTop) el.animate([{ transform: `translateY(${old - el.offsetTop}px)` }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.2,.9,.3,1)' });
  });
}

let soon = 0;
boot({
  onSettings(w) {
    cfg = withDefaults('leaderboard', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    rows.clear();
    box.classList.toggle('bars', !!cfg.showBars);
    box.innerHTML = `${cfg.title ? `<h2>${esc(cfg.title)}</h2>` : ''}<ol></ol><div class="none">${esc(cfg.empty)}</div>`;
    refresh();
  },
  // Au plus un rafraîchissement par seconde, même quand le chat va très vite.
  onEvent() { soon ||= setTimeout(() => { soon = 0; refresh(); }, 1000); },
  onState() { refresh(); },
});
