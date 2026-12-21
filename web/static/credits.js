import { boot, esc, fill, setCss, applyTextStyle, getPeople, nameSet, toLines, onSourceActive } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'credits';
let cfg = null, anim = null, turn = 0;

const by = k => (a, b) => b[k] - a[k] || a.name.localeCompare(b.name);
const alpha = (a, b) => a.name.localeCompare(b.name);
const num = n => Math.round(n).toLocaleString();

/** Qui apparaît dans chaque section, et le détail affiché à côté du pseudo. */
const SECTIONS = {
  raids: [p => p.raid > 0, by('raid'), p => num(p.raid)],
  follows: [p => p.follow, alpha],
  subs: [p => p.sub, alpha],
  gifts: [p => p.gifts > 0, by('gifts'), p => '×' + num(p.gifts)],
  bits: [p => p.bits > 0, by('bits'), p => num(p.bits)],
  tips: [p => p.tips > 0, by('tips'), p => num(p.tips)],
  mods: [p => p.role === 'mod', alpha],
  chatters: [p => p.messages > 0 && p.role !== 'mod' && p.role !== 'broadcaster', by('messages')],
};

async function build() {
  const skip = nameSet(cfg.ignore);
  const people = (await getPeople()).filter(p => !skip.has(p.name.toLowerCase()));
  const blocks = Object.entries(SECTIONS).map(([key, [test, sort, detail]]) => {
    const list = cfg.sections[key] ? people.filter(test).sort(sort) : [];
    if (!list.length) return '';
    const names = list.slice(0, 400).map(p => `<li><span>${esc(p.name)}</span>${detail ? `<i>${detail(p)}</i>` : ''}</li>`).join('');
    return `<section class="${key}${list.length > 8 ? ' many' : ''}"><h2>${esc(cfg.titles[key])}</h2><ul>${names}</ul></section>`;
  }).join('');
  const extra = toLines(cfg.extra).map(l => `<li><span>${esc(l)}</span></li>`).join('');
  root.innerHTML = `<div class="roll"><h1>${fill(cfg.title, {})}</h1>${blocks}${extra ? `<section class="extra"><ul>${extra}</ul></section>` : ''}<h3>${fill(cfg.footer, {})}</h3></div>`;
}

async function start() {
  if (!cfg) return;
  const mine = ++turn;
  if (anim) { anim.onfinish = null; anim.cancel(); }
  await build();
  if (mine !== turn) return;
  const roll = root.firstChild;
  const h = roll.offsetHeight, from = innerHeight;
  // Sans boucle, le générique s'arrête sur le mot de la fin, au milieu de l'écran.
  const end = cfg.loop ? -h : -(h - roll.lastChild.offsetHeight / 2 - innerHeight / 2);
  anim = roll.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${end}px)` }],
    { duration: ((from - end) / Math.max(10, Number(cfg.speed) || 70)) * 1000, fill: 'both', easing: 'linear' });
  if (cfg.loop) anim.onfinish = start;
}

boot({
  onSettings(w) {
    cfg = withDefaults('credits', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    start();
  },
  onEvent(ev) { if (ev.kind === 'credits') start(); },
});
onSourceActive(start);
