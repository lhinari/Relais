import { boot, esc, setCss, applyTextStyle } from './runtime.js';
import { withDefaults } from './defaults.js';
import { BRANDS } from './brands.js';

const root = document.getElementById('root');
root.className = 'tw-root socials';
let cfg = null, i = 0, timer;

function card(it) {
  const b = BRANDS[it.brand] || BRANDS.web;
  const el = document.createElement('div');
  el.className = 'tw soc';
  // Un logo noir sur fond sombre serait invisible : pastille blanche dans ce cas.
  const dark = /^#[01]/.test(b.color);
  const st = cfg.brandColors ? `background:${dark ? '#ffffff' : b.color};color:${dark ? b.color : '#ffffff'}` : '';
  el.innerHTML = `<span class="logo" style="${st}"><svg viewBox="0 0 24 24"><path fill="currentColor" d="${b.path}"/></svg></span><span>${esc(it.text)}</span>`;
  return el;
}

const items = () => (cfg.items || []).filter(x => x.text);

function show() {
  const list = items();
  if (!list.length) return root.replaceChildren();
  const old = root.lastChild;
  if (list.length === 1 && old) return;
  const el = card(list[i++ % list.length]);
  if (old) old.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-60%)', opacity: 0 }], { duration: 320, easing: 'ease-in', fill: 'both' }).onfinish = () => old.remove();
  el.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: old ? 260 : 0, easing: 'cubic-bezier(.2,1.2,.3,1)', fill: 'both' });
  root.append(el);
}

boot({
  onSettings(w) {
    cfg = withDefaults('socials', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    clearInterval(timer);
    root.replaceChildren();
    root.classList.toggle('all', cfg.mode === 'list');
    i = 0;
    if (cfg.mode === 'list') root.append(...items().map(card));
    else { show(); timer = setInterval(show, Math.max(2, Number(cfg.every) || 6) * 1000); }
  },
});
