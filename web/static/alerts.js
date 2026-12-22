import { boot, fill, esc, setCss, hexA } from './runtime.js';
import { withDefaults } from './defaults.js';
import { glyph } from './glyphs.js';
import { Fx } from './fx.js';

const stage = document.getElementById('root');
const root = document.documentElement;
const queue = [];
let cfg = null;
let fx = null;
let current = null; // { el, timer, audio, done }

function applyStyle() {
  const s = cfg.style;
  const vars = {
    '--font': `'${s.font}'`, '--size': s.size + 'px', '--weight': s.weight,
    '--color': s.color, '--accent': s.accent, '--accent2': s.accent2, '--bg': hexA(s.cardColor, s.cardOpacity), '--radius': s.cardRadius + 'px', '--pad': '26px', '--msg-size': s.msgSize + 'px',
    '--msg-color': s.msgColor, '--img': s.imageSize + 'px', '--speed': s.speed + 's',
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  document.body.className = `layout-${s.layout} pos-${s.overPos || 'center'}` + (s.shadow ? ' shadow' : '') + (s.card ? ' carded' : '');
  setCss('custom-css', cfg.css);
}

const norm = s => String(s ?? '').trim().toLowerCase();

/**
 * Réglages de l'alerte : variante propre à la récompense (points de chaîne),
 * sinon la variante la plus haute atteinte par le montant.
 */
function resolve(ev) {
  const base = cfg.kinds[ev.kind];
  if (!base || !base.enabled) return null;
  let variant;
  if (ev.kind === 'redeem') {
    const key = norm(ev.reward);
    variant = (base.variants || []).find(v => v.enabled !== false && v.reward && norm(v.reward) === key);
    if (!variant && base.onlyListed) return null;
  } else {
    const amount = Number(ev.amount) || 0;
    variant = [...(base.variants || [])]
      .filter(v => v.enabled !== false && amount >= (Number(v.min) || 0))
      .sort((a, b) => (Number(b.min) || 0) - (Number(a.min) || 0))[0];
  }
  if (!variant) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(variant)) if (v !== '' && v !== null && v !== undefined) out[k] = v;
  return out;
}

const FX_SHAPES = { confetti: ['rect', 'rect', 'dot'], hearts: ['heart'], stars: ['star', 'star', 'dot'] };

/** Salve de particules à l'arrivée de l'alerte, plus fournie pour les gros événements. */
function celebrate(ev) {
  const shapes = FX_SHAPES[cfg.style.fx];
  if (!shapes) return;
  fx ||= new Fx();
  const big = ['giftbomb', 'raid'].includes(ev.kind) || (ev.kind === 'cheer' && ev.amount >= 1000);
  fx.burst({ shapes, count: big ? 170 : 80, power: big ? 1.2 : .85, colors: [cfg.style.accent, cfg.style.accent2, '#ffffff', cfg.style.color] });
}

const isVideo = url => /\.(webm|mp4|mov|m4v)(\?|$)/i.test(url);

function show(ev, a) {
  const el = document.createElement('div');
  el.className = 'alert';
  el.dataset.event = ev.kind;
  let media = '';
  if (a.image) {
    media = isVideo(a.image)
      ? `<video src="${esc(a.image)}" autoplay playsinline ${a.sound ? 'muted' : ''}></video>`
      : `<img src="${esc(a.image)}" alt="">`;
  }
  else if (cfg.style.icon) media = `<div class="emblem">${glyph(ev.kind)}</div>`;
  const kicker = cfg.style.kicker && a.kicker ? `<div class="kicker">${fill(a.kicker, ev, false)}</div>` : '';
  const msg = a.showMessage && ev.message ? `<div class="msg">${esc(ev.message)}</div>` : '';
  el.innerHTML = `${media ? `<div class="media">${media}</div>` : ''}<div class="text">${kicker}<div class="title">${fill(a.text, ev)}</div>${msg}</div>`;
  // Le texte peut apparaître après l'image et disparaître avant la fin de l'alerte.
  const textEl = el.querySelector('.text');
  const textDelay = Math.max(0, Number(a.textDelay) || 0);
  const textDuration = Math.max(0, Number(a.textDuration) || 0);
  if (textDelay > 0) {
    textEl.classList.add('t-wait');
    setTimeout(() => textEl.classList.remove('t-wait'), textDelay * 1000);
  }
  if (textDuration > 0) setTimeout(() => textEl.classList.add('t-out'), (textDelay + textDuration) * 1000);
  const vid = el.querySelector('video');
  if (vid) vid.volume = Math.min(1, (Number(a.volume) || 0) / 100);
  el.style.animation = `in-${cfg.style.animIn} var(--speed) both`;
  stage.replaceChildren(el);
  celebrate(ev);

  let audio = null;
  if (a.sound) {
    audio = new Audio(a.sound);
    audio.volume = Math.min(1, (Number(a.volume) || 0) / 100);
    audio.play().catch(() => {});
  }
  const state = { el, audio, finished: false };
  state.timer = setTimeout(() => hide(state), Math.max(1, Number(a.duration) || 6) * 1000);
  return state;
}

function hide(state) {
  if (state.finished) return;
  state.finished = true;
  clearTimeout(state.timer);
  let ended = false;
  const end = () => {
    if (ended) return;
    ended = true;
    state.el.remove();
    if (state.audio) state.audio.pause();
    // L'alerte reste « en cours » pendant la pause : celle qui arrive à ce moment-là attend son tour.
    setTimeout(() => { current = null; next(); }, (Number(cfg.style.gap) || 0) * 1000);
  };
  if (cfg.style.animOut === 'none') return end();
  state.el.style.animation = `out-${cfg.style.animOut} var(--speed) both`;
  state.el.addEventListener('animationend', end, { once: true });
  setTimeout(end, (Number(cfg.style.speed) || 0.6) * 1000 + 200); // filet de sécurité
}

function next() {
  if (current || !cfg) return;
  while (queue.length) {
    const ev = queue.shift();
    const a = resolve(ev);
    if (a) { current = show(ev, a); return; }
  }
}

boot({
  onSettings(w) {
    cfg = withDefaults('alerts', w.settings);
    applyStyle();
    next();
  },
  onEvent(ev) {
    if (ev.kind === 'alert_skip') { if (current) hide(current); return; }
    if (ev.kind === 'alert_clear') { queue.length = 0; if (current) hide(current); return; }
    if (!cfg || !(ev.kind in cfg.kinds)) return;
    if (ev.fromBomb) return; // le « gift bomb » a déjà sa propre alerte
    if (queue.length > 200) queue.shift();
    queue.push(ev);
    next();
  },
});
