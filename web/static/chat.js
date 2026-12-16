import { boot, esc, setCss, hexA } from './runtime.js';
import { withDefaults } from './defaults.js';

const box = document.getElementById('chat');
const root = document.documentElement;
const PALETTE = ['#ff6b8b', '#ffb84d', '#ffe066', '#7ee081', '#4dd4ff', '#7aa2ff', '#c084fc', '#ff8fd1', '#5eead4'];
let cfg = null;
let ignore = new Set();

function nameColor(ev) {
  if (ev.color) return ev.color;
  let h = 0;
  for (const c of ev.user || '') h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

function applyStyle() {
  const vars = {
    '--font': `'${cfg.font}'`, '--size': cfg.size + 'px', '--color': cfg.color,
    '--name-weight': cfg.nameWeight, '--bubble': hexA(cfg.bubbleColor, cfg.bubbleOpacity),
    '--radius': cfg.radius + 'px',
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  box.className = (cfg.bubble ? 'bubble' : '') + (cfg.shadow ? ' shadow' : '');
  ignore = new Set(String(cfg.ignore).split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
  setCss('custom-css', cfg.css);
  trim();
}

function trim() {
  const max = Math.max(1, Number(cfg.maxMessages) || 30);
  while (box.children.length > max) box.firstElementChild.remove();
}

function add(ev) {
  if (ignore.has((ev.user || '').toLowerCase()) || ignore.has(ev.login || '')) return;
  if (cfg.hideShared && ev.sharedGuest) return;
  if (cfg.hideCommands && (ev.text || '').trim().startsWith('!')) return;

  const line = document.createElement('div');
  line.className = 'line' + (ev.action ? ' action' : '');
  if (ev.msgId) line.dataset.msg = ev.msgId;
  if (ev.login) line.dataset.login = ev.login;
  const color = nameColor(ev);
  line.style.setProperty('--user-color', color);

  const badges = cfg.showBadges ? (ev.badges || []).map(b => `<img class="badge" src="${esc(b.url)}" alt="">`).join('') : '';
  const parts = (ev.parts && ev.parts.length ? ev.parts : [{ t: 'text', v: ev.text || '' }])
    .map(p => p.t === 'emote' ? `<img class="emote" src="${esc(p.url)}" alt="${esc(p.alt || '')}">` : esc(p.v))
    .join('');
  line.innerHTML = `${badges}<span class="name" style="color:${esc(color)}">${esc(ev.user)}</span>${ev.action ? ' ' : '<span class="sep">: </span>'}<span class="text">${parts}</span>`;
  if (cfg.anim !== 'none') line.style.animation = `in-${cfg.anim} .35s both`;
  box.appendChild(line);
  trim();

  const hideAfter = Number(cfg.hideAfter) || 0;
  if (hideAfter > 0) {
    setTimeout(() => {
      line.classList.add('gone');
      setTimeout(() => line.remove(), 450);
    }, hideAfter * 1000);
  }
}

boot({
  onSettings(w) {
    cfg = withDefaults('chat', w.settings);
    applyStyle();
  },
  onEvent(ev) {
    if (!cfg) return;
    switch (ev.kind) {
      case 'chat': add(ev); break;
      case 'chat_delete': box.querySelectorAll(`[data-msg="${CSS.escape(ev.msgId || '')}"]`).forEach(e => e.remove()); break;
      case 'chat_purge': box.querySelectorAll(`[data-login="${CSS.escape(ev.login || '')}"]`).forEach(e => e.remove()); break;
      case 'chat_clear': box.replaceChildren(); break;
    }
  },
});
