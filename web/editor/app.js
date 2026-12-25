import { ALERT_KINDS, isHype, LABEL_SOURCES, withDefaults } from '/static/defaults.js';
import { icon, isIcon } from '/editor/icons.js';
import { themesFor, applyTheme, STYLES, GOAL_BARS, CATEGORIES, LIBRARY, PACKS, packSettings, build } from '/editor/presets.js';
import { BRANDS } from '/static/brands.js';
import { glyph } from '/static/glyphs.js';
import { tr, trDeep, trCode, setLang, lang, LANGS, chosenLang } from '/editor/i18n.js';

// =================================================================== outils

const $ = (sel, el = document) => el.querySelector(sel);

/** h('div.cls', {attrs}, enfants…) — les icônes (icon('…')) sont insérées comme images. */
function h(tag, attrs = {}, ...kids) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else if (k === 'html') el.innerHTML = v;
    else if ((k === 'title' || k === 'placeholder') && typeof v === 'string') el.setAttribute(k, tr(v));
    else if (k in el && !['list', 'form'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    if (isIcon(kid)) el.append(svg(kid));
    else el.append(kid instanceof Node ? kid : typeof kid === 'string' ? tr(kid) : String(kid));
  }
  return el;
}

function svg(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup;
  return t.content.firstChild;
}

async function api(path, method = 'GET', body) {
  const opts = { method, headers: {} };
  if (body instanceof Blob) opts.body = body;
  else if (body !== undefined) { opts.body = JSON.stringify(body); opts.headers['content-type'] = 'application/json'; }
  const r = await fetch(path, opts);
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}`);
  return r.status === 204 ? null : r.json();
}

let hudTimer;
function hud(msg, ok = true) {
  const el = $('#hud');
  el.replaceChildren(svg(icon(ok ? 'check' : 'info')), h('span', {}, msg));
  el.classList.add('show');
  clearTimeout(hudTimer);
  hudTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const fmtSize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' Mo' : Math.max(1, Math.round(b / 1024)) + ' Ko';
const locale = () => (lang === 'fr' ? 'fr-FR' : 'en-US');
const fmtNum = n => Number(n || 0).toLocaleString(locale());

// =================================================================== feuilles, menus

function closeSheet() { $('#overlay').replaceChildren(); }

function sheet({ title, desc, body, foot, width }) {
  const s = h('div.sheet', { style: width ? `width:min(${width}px,92vw)` : '' },
    h('div.sheet-head', {}, h('h2', {}, title), desc && h('p', {}, desc)),
    h('div.sheet-body', {}, body),
    h('div.sheet-foot', {}, foot || h('button.btn', { onclick: closeSheet }, 'Fermer')));
  const back = h('div.sheet-back', { onmousedown: e => { if (e.target === back) closeSheet(); } }, s);
  $('#overlay').replaceChildren(back);
  return s;
}

function confirmSheet(title, desc, okLabel, danger = true) {
  return new Promise(resolve => {
    const done = v => { closeSheet(); resolve(v); };
    sheet({
      title, desc, width: 440, body: null,
      foot: [h('button.btn', { onclick: () => done(false) }, 'Annuler'),
        h(`button.btn.primary`, { style: danger ? 'background:var(--red)' : '', onclick: () => done(true) }, okLabel)],
    });
  });
}

function menu(anchor, items) {
  closeMenu();
  const r = anchor.getBoundingClientRect();
  const m = h('div.menu', {}, items.map(it => it === '-' ? h('hr')
    : h(`button${it.danger ? '.danger' : ''}`, { onclick: () => { closeMenu(); it.run(); } }, it.icon && icon(it.icon), it.label)));
  document.body.append(m);
  const left = Math.min(r.right - m.offsetWidth, window.innerWidth - m.offsetWidth - 8);
  m.style.left = Math.max(8, left) + 'px';
  m.style.top = (r.bottom + 6) + 'px';
  setTimeout(() => document.addEventListener('mousedown', outside), 0);
  function outside(e) { if (!m.contains(e.target)) closeMenu(); }
  m._outside = outside;
}
function closeMenu() {
  document.querySelectorAll('.menu').forEach(m => { document.removeEventListener('mousedown', m._outside); m.remove(); });
}

// =================================================================== état global

const KINDS = {
  alerts:    { label: 'Alertes', icon: 'bell', color: '#ff9f0a', desc: 'Follows, subs, bits, raids, train de la hype… avec file d\'attente, sons et variantes.', size: '1920 × 1080', preview: '1920x1080' },
  chat:      { label: 'Chat', icon: 'chat', color: '#30c759', desc: 'Ton chat avec badges, emotes, thèmes et filtres.', size: '450 × 800', preview: '450x800' },
  goal:      { label: 'Objectif', icon: 'target', color: '#ff375f', desc: 'Barre de progression : follows, subs, bits…', size: '800 × 120', preview: '800x120' },
  eventlist: { label: 'Derniers événements', icon: 'list', color: '#0a84ff', desc: 'La liste des derniers follows, subs, bits et raids.', size: '400 × 400', preview: '400x400' },
  label:     { label: 'Étiquette', icon: 'tag', color: '#5e5ce6', desc: 'Dernier follow, dernier sub, top bits, totaux de session…', size: '600 × 80', preview: '600x80' },
  counter:   { label: 'Compteur', icon: 'hash', color: '#32ade6', desc: 'Morts, victoires, câlins… que tu incrémentes à la main ou via Streamer.bot.', size: '500 × 100', preview: '500x100' },
  timer:     { label: 'Minuteur', icon: 'timer', color: '#bf5af2', desc: 'Compte à rebours, avec mode subathon qui ajoute du temps.', size: '500 × 140', preview: '500x140' },
  custom:    { label: 'Personnalisé', icon: 'code', color: '#a2845e', desc: 'Ton propre HTML/CSS/JS, compatible avec les widgets StreamElements.', size: 'au choix', preview: '1920x1080' },
  credits:   { label: 'Générique de fin', icon: 'film', color: '#af52de', desc: 'Remercie tous ceux qui ont participé au live.', size: '1920 × 1080', preview: '1920x1080' },
  leaderboard: { label: 'Classement', icon: 'trophy', color: '#e0a100', desc: 'Les plus actifs de la session.', size: '500 × 400', preview: '500x400' },
  giveaway:  { label: 'Giveaway', icon: 'gift', color: '#ff2d92', desc: 'Inscription par le chat et tirage animé.', size: '640 × 400', preview: '640x400' },
  poll:      { label: 'Sondage', icon: 'poll', color: '#0a84ff', desc: 'Le chat vote avec un chiffre.', size: '640 × 480', preview: '640x480' },
  wheel:     { label: 'Roue', icon: 'wheel', color: '#ff6b22', desc: 'Une roue à lancer à la main ou avec tes points de chaîne.', size: '700 × 700', preview: '700x700' },
  boss:      { label: 'Boss', icon: 'boss', color: '#ff375f', desc: 'Le chat le tape avec ses follows, subs et bits.', size: '500 × 500', preview: '500x500' },
  emotes:    { label: 'Pluie d\'emotes', icon: 'smile', color: '#30b0a0', desc: 'Les emotes du chat envahissent l\'écran.', size: '1920 × 1080', preview: '1920x1080' },
  ticker:    { label: 'Bandeau défilant', icon: 'ticker', color: '#5e5ce6', desc: 'Tes messages et les derniers noms défilent.', size: '1920 × 60', preview: '1920x60' },
  clock:     { label: 'Horloge', icon: 'clock', color: '#636366', desc: 'L\'heure, la date ou la durée du live.', size: '500 × 120', preview: '500x120' },
  socials:   { label: 'Réseaux sociaux', icon: 'share', color: '#0a84ff', desc: 'Tes liens, en rotation ou en liste.', size: '500 × 100', preview: '500x100' },
  welcome:   { label: 'Bienvenue', icon: 'hand', color: '#34a853', desc: 'Salue chaque personne à son premier message.', size: '600 × 240', preview: '600x240' },
  ambience:  { label: 'Ambiance', icon: 'snow', color: '#32ade6', desc: 'Neige, pétales, cœurs… par-dessus ta scène.', size: '1920 × 1080', preview: '1920x1080' },
  scene:     { label: 'Scène', icon: 'screen', color: '#bf5af2', desc: 'Écrans de début, de pause et de fin.', size: '1920 × 1080', preview: '1920x1080' },
  frame:     { label: 'Cadre de caméra', icon: 'frame', color: '#ff9f0a', desc: 'Un contour animé pour ta webcam ou ton avatar.', size: '800 × 600', preview: '800x600' },
};
const LIB_PAGE = { label: 'Bibliothèque', icon: 'library', color: '#7c5cff' };
const HOME_PAGE = { label: 'Accueil', icon: 'home', color: '#7c5cff' };
const PAGES = {
  activity: { label: 'Activité', icon: 'pulse', color: '#ff3b30' },
  media: { label: 'Médiathèque', icon: 'photo', color: '#ffb300' },
  connection: { label: 'Streamer.bot', icon: 'plug', color: '#32ade6' },
  settings: { label: 'Réglages', icon: 'gear', color: '#8e8e93' },
};

const app = {
  widgets: [], status: {}, port: location.port, version: '',
  current: null, ui: { tab: null, alertKind: 'follow' },
  feed: [], sizeFor: {}, bg: 'bg-scene', state: {},
  sections: {}, // sections de réglages ouvertes ou fermées à la main
  history: {}, // id -> { undo: [], redo: [], last: 0, key: '' }
};

// =================================================================== barre latérale

const SB_LABEL = { connected: 'Streamer.bot connecté', connecting: 'Connexion…', disconnected: 'Streamer.bot hors ligne', auth_failed: 'Mot de passe refusé' };

function tile(kindInfo) {
  return h('span.tile', { style: `--c:${kindInfo.color}` }, icon(kindInfo.icon));
}

// ----- lumière et réactions en direct

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const isColor = c => /^#[0-9a-f]{6}$/i.test(c || '');
/** Couleur d'un widget : celle de son style, sinon celle de son type. */
const colorOf = w => (isColor(w.settings?.style?.accent) ? w.settings.style.accent : KINDS[w.kind]?.color || '#7c5cff');
const setGlow = c => document.documentElement.style.setProperty('--glow', c);

const EV_COLOR = { follow: '#ff5c8a', sub: '#8b6cff', resub: '#8b6cff', giftsub: '#c05cff', giftbomb: '#c05cff', cheer: '#1fb6d6', raid: '#ff9130', redeem: '#2f8bff', tip: '#2fb56a', hypestart: '#ff5a3c', hypelevel: '#ff5a3c', hypeend: '#ff5a3c' };
const evIcon = kind => h('span.ev-ic', { style: `--c:${EV_COLOR[kind] || '#8a7fa6'}` }, ALERT_KINDS[kind] ? svg(glyph(kind)) : icon(KINDS[kind]?.icon || 'pulse'));

/** Un événement arrive : la lumière bat, et la barre latérale dit qui c'est. */
let nowTimer;
function react(ev) {
  if (!ALERT_KINDS[ev.kind]) return;
  const main = $('#main');
  main.classList.remove('beat');
  void main.offsetWidth;
  main.classList.add('beat');
  app.now = [ev.user, tr(ALERT_KINDS[ev.kind].label)].filter(Boolean).join(' · ');
  renderSidebar();
  clearTimeout(nowTimer);
  nowTimer = setTimeout(() => { app.now = null; renderSidebar(); }, 4000);
}

// ----- mises à jour
app.update = { state: 'unknown' };

function updateBanner() {
  const u = app.update;
  if (u.state === 'available') {
    return h('button.update-banner', { onclick: installUpdate, title: 'Installer maintenant' },
      icon('import'), h('span', {}, h('b', {}, `Relais ${u.version} disponible`), h('small', {}, 'Cliquer pour installer')));
  }
  if (u.state === 'downloading' || u.state === 'installing') {
    return h('div.update-banner.busy', {}, h('span', {},
      h('b', {}, u.state === 'installing' ? 'Installation…' : `Téléchargement… ${u.pct || 0} %`),
      h('small', {}, 'Relais va redémarrer tout seul')));
  }
  return null;
}

async function installUpdate() {
  const u = app.update;
  const ok = await confirmSheet(`Installer Relais ${u.version} ?`,
    (u.notes ? u.notes + '\n\n' : '') + 'Relais va se fermer quelques secondes puis redémarrer. Tes widgets et réglages sont conservés. Dans OBS ou Meld, les widgets se reconnectent tout seuls.',
    'Installer', false);
  if (!ok) return;
  app.update = { ...u, state: 'downloading', pct: 0 };
  renderSidebar();
  await api('/api/update/install', 'POST').catch(() => setUpdate(u, true));
}

function setUpdate(u, failed) {
  if (!u) return;
  if (failed) hud('Installation impossible', false);
  // Ne pas écraser la progression par un ancien résultat.
  else if ((app.update.state === 'downloading' || app.update.state === 'installing') && u.state === 'available') return;
  app.update = u;
  renderSidebar();
  if (location.hash === '#/settings') refreshUpdateCell();
}

function updateCellContent() {
  const u = app.update;
  const txt = {
    unknown: 'Pas encore vérifié', uptodate: 'Relais est à jour', available: `Version ${u.version} disponible`,
    downloading: `Téléchargement… ${u.pct || 0} %`, installing: 'Installation…', checking: 'Recherche…',
    error: 'Vérification impossible',
  }[u.state] || '';
  return [
    h('div.lbl', {}, 'Mises à jour', h('small', { title: u.detail || '' }, u.state === 'error' ? 'Vérification impossible (pas de connexion ?)' : txt)),
    h('div.ctl', {}, u.state === 'available'
      ? h('button.btn.primary', { onclick: installUpdate }, icon('import'), 'Installer')
      : h('button.btn', {
        disabled: ['checking', 'downloading', 'installing'].includes(u.state),
        onclick: async () => { app.update = { ...app.update, state: 'checking' }; refreshUpdateCell(); setUpdate(await api('/api/update', 'POST').catch(() => ({ state: 'error' }))); },
      }, 'Rechercher')),
  ];
}

/** Mises à jour : canal, installation automatique, recherche. */
function updateGroup() {
  const save = body => api('/api/channel', 'PUT', body);
  const seg = h('div.segmented');
  const note = h('div.group-foot');
  const draw = () => {
    seg.replaceChildren(...[['stable', 'Stable'], ['beta', 'Bêta']].map(([v, l]) => h(`button${app.channel === v ? '.on' : ''}`, {
      onclick: async () => {
        if (app.channel === v) return;
        if (v === 'beta' && !await confirmSheet('Passer au canal bêta ?', 'Tu recevras les nouveautés en avance, mais une bêta peut contenir des bugs. Évite d\'en installer une juste avant un live. Tu pourras revenir au canal stable quand tu veux.', 'Passer en bêta', false)) return;
        app.channel = v;
        app.update = { ...app.update, state: 'checking' };
        draw(); refreshUpdateCell(); renderSidebar();
        setUpdate(await save({ channel: v }).catch(() => ({ state: 'error' })));
      },
    }, l)));
    note.textContent = tr(app.channel === 'beta'
      ? 'Bêta : les nouveautés en avance, avec parfois des bugs. Une version stable plus récente t\'est aussi proposée.'
      : app.version.includes('-') ? 'Tu gardes la bêta installée jusqu\'à la prochaine version stable.' : 'Stable : les versions terminées et testées.');
  };
  draw();
  return [
    ...group('Mises à jour', [
      h('div.cell', { id: 'update-cell' }, ...updateCellContent().filter(Boolean)),
      h('div.cell', {}, h('div.lbl', {}, 'Canal de mise à jour'), h('div.ctl', {}, seg)),
      h('div.cell', {}, h('div.lbl', {}, 'Installer automatiquement', h('small', {}, 'Au lancement de Relais seulement, jamais pendant que tu t\'en sers')),
        h('div.ctl', {}, h('label.switch', {}, h('input', {
          type: 'checkbox', checked: app.autoUpdate,
          onchange: async e => { app.autoUpdate = e.target.checked; await save({ autoUpdate: app.autoUpdate }).catch(() => hud('Impossible de modifier ce réglage', false)); },
        }), h('span')))),
    ]),
    note,
  ];
}

function refreshUpdateCell() {
  const c = document.getElementById('update-cell');
  if (c) c.replaceChildren(...updateCellContent().filter(Boolean));
}

function renderSidebar() {
  const sb = app.status.sb || {};
  const route = location.hash;
  const item = (href, info, name, meta) => h(`a.item${route === href ? '.active' : ''}`, { href, title: name, 'aria-current': route === href ? 'page' : null }, info.plain ? icon(info.icon) : tile(info), h('span.name', {}, name), meta && h('span.meta', {}, meta));
  $('#sidebar').replaceChildren(
    h('div.app-title', {}, h('div.app-icon', {}, icon('logo')), h('b', {}, 'Relais'), app.channel === 'beta' && h('span.beta-tag', {}, 'Bêta')),
    item('#/home', { ...HOME_PAGE, plain: true }, HOME_PAGE.label),
    item('#/library', { ...LIB_PAGE, plain: true }, LIB_PAGE.label),
    h('div.side-label', {}, h('span', {}, 'Mes widgets'),
      h('button.btn.plain.icon.sm', { title: 'Ajouter un widget', onclick: () => { location.hash = '#/library'; } }, icon('plus'))),
    h('div.side-list', {},
      app.widgets.length
        ? app.widgets.map(w => item(`#/w/${w.id}`, KINDS[w.kind] || KINDS.label, w.name || 'Sans nom'))
        : h('div', { style: 'padding:6px 10px;color:var(--text3);font-size:12px' }, 'Aucun widget pour l\'instant')),
    h('div.side-label', {}, h('span', {}, 'Relais')),
    ...Object.entries(PAGES).map(([k, info]) => item(`#/${k}`, { ...info, plain: true }, info.label)),
    h('div.side-foot', {},
      updateBanner(),
      h('a.status', { href: '#/connection', title: sb.detail || '' },
        h(`span.dot.${sb.state || 'connecting'}`), app.now ? h('span', {}, h('span.now', { style: 'display:block' }, app.now)) : h('span', {}, SB_LABEL[sb.state] || 'Connexion…'))));
}

// =================================================================== connexion temps réel

function connectWs() {
  const ws = new WebSocket(`ws://${location.host}/ws`);
  ws.onmessage = e => {
    let m;
    try { m = JSON.parse(e.data); } catch { return; }
    if (m.type === 'update') setUpdate(m.update, m.failed);
    // Les nouvelles tentatives après un échec restent « hors ligne » : le voyant ne clignote pas.
    const retry = m.type === 'status' && m.sb.state === 'connecting' && app.status.sb?.state === 'disconnected' && location.hash !== '#/connection';
    if (m.type === 'status' && !retry) { app.status.sb = m.sb; renderSidebar(); if (location.hash === '#/home') refreshHome(); if (location.hash === '#/connection') refreshConnStatus(); }
    if (m.type === 'event' && m.event && !String(m.event.kind).startsWith('chat_')) {
      app.feed.unshift({ ev: m.event, test: m.test, at: new Date() });
      app.feed.length = Math.min(app.feed.length, 200);
      react(m.event);
      if (location.hash === '#/activity') renderActivity(false);
    }
    if (m.type === 'state' && !m.preview) {
      app.state = m.state || app.state;
      if (location.hash === '#/activity') renderActivity(false);
      if (location.hash === '#/home') refreshHome();
    }
  };
  ws.onclose = () => setTimeout(connectWs, 1500);
}

// =================================================================== navigation

/** Carte d'un widget sur l'accueil : elle se transforme en scène quand on l'ouvre, et inversement. */
const cardOf = id => document.querySelector(`.wcard[data-id="${CSS.escape(id)}"] .demo`);

function route() {
  closeMenu();
  const id = location.hash.match(/^#\/w\/(.+)$/)?.[1];
  const from = app.current && location.hash === '#/home' ? app.current.id : null;
  const card = id && cardOf(id);
  if (calm.matches || !document.startViewTransition || !(card || from)) return go();
  if (card) card.style.viewTransitionName = 'stage';
  app.morphing = true;
  const t = document.startViewTransition(() => {
    go();
    const back = from && cardOf(from);
    if (back) back.style.viewTransitionName = 'stage';
  });
  t.finished.finally(() => { app.morphing = false; const back = from && cardOf(from); if (back) back.style.viewTransitionName = ''; });
}

function go() {
  const hash = location.hash || '';
  renderSidebar();
  const m = hash.match(/^#\/w\/(.+)$/);
  if (m) {
    const w = app.widgets.find(x => x.id === m[1]);
    if (w) return showEditor(w);
  }
  app.current = null;
  app.placing = null;
  setGlow('#7c5cff');
  if (hash === '#/library') return renderLibrary();
  if (hash === '#/activity') return renderActivity(true);
  if (hash === '#/media') return renderMedia();
  if (hash === '#/connection') return renderConnection();
  if (hash === '#/settings') return renderSettings();
  if (hash !== '#/home') { history.replaceState(null, '', '#/home'); renderSidebar(); }
  renderHome();
}
window.addEventListener('hashchange', route);

function setMain(...nodes) {
  const main = $('#main');
  main.replaceChildren(...nodes);
  main.classList.remove('page-enter', 'beat');
  if (app.morphing) return;
  void main.offsetWidth;
  main.classList.add('page-enter');
}

// =================================================================== création, import, export

async function createWidget(kind, name, settings) {
  // Un nouveau widget reçoit ses textes par défaut dans la langue de l'interface.
  let s = settings ? withDefaults(kind, settings) : trDeep(withDefaults(kind, {}));
  if (!settings && kind === 'custom') s = { ...s, js: trCode(withDefaults(kind, {}).js) };
  const w = await api('/api/widgets', 'POST', { kind, name, settings: s });
  app.widgets.push(w);
  location.hash = `#/w/${w.id}`;
  return w;
}

// ----- aperçu animé (page /demo), chargé seulement quand il est à l'écran

const DEMO_SIZE = {
  alerts: [780, 440], chat: [420, 262], goal: [620, 160], eventlist: [380, 300], label: [480, 110], counter: [420, 110], timer: [460, 140], credits: [1100, 690], leaderboard: [460, 330],
  giveaway: [600, 340], poll: [620, 390], wheel: [560, 560], boss: [500, 500], emotes: [800, 500], ticker: [900, 90], clock: [480, 130], socials: [480, 120], welcome: [520, 210], ambience: [800, 500], scene: [1440, 900], frame: [800, 500],
};
/** Types dessinés plein cadre : l'aperçu remplit la carte. */
const FULL = ['scene', 'ambience', 'emotes', 'credits'];

/** Un aperçu reste muet, même quand l'image d'une alerte est une vidéo sonore. */
const silent = s => JSON.stringify({ lang, settings: s }, (k, v) => (k === 'volume' ? 0 : v));
const demoUrl = (kind, settings) => `/demo/${kind}#${encodeURIComponent(silent(settings))}`;
let asleep = !!window.relaisAsleep;
const seen = new IntersectionObserver(list => {
  for (const { target, isIntersecting } of list) {
    target._seen = isIntersecting;
    if (asleep) continue;
    if (isIntersecting && !target.firstChild) target.append(h('iframe', { src: target._url, tabIndex: -1, title: 'Aperçu' }));
    else if (!isIntersecting) target.replaceChildren();
  }
}, { rootMargin: '120px' });

/** Fenêtre cachée : les aperçus s'arrêtent, pour ne rien coûter pendant un live (appelé aussi par l'app). */
window.relaisSleep = on => {
  asleep = on;
  if (!on) sessionStorage.relaisWoke = 1;
  document.querySelectorAll('.demo-frame').forEach(b => {
    if (on) b.replaceChildren();
    else if (b._seen && !b.firstChild) b.append(h('iframe', { src: b._url, tabIndex: -1, title: 'Aperçu' }));
  });
};
document.addEventListener('visibilitychange', () => window.relaisSleep(document.hidden));

function demoStage(kind, settings) {
  let [w, hh] = DEMO_SIZE[kind] || [800, 500];
  if (kind === 'goal' && settings.shape === 'ring') [w, hh] = [420, 420];
  if (kind === 'socials' && settings.mode === 'list') hh = 260;
  if (kind === 'eventlist' && settings.direction === 'row') [w, hh] = [640, 80];
  const box = h('div.demo-frame', { style: `width:${w}px;height:${hh}px` });
  box._url = demoUrl(kind, settings);
  const stage = h('div.demo', { 'aria-hidden': 'true' }, box);
  const fit = () => {
    // clientWidth ignore l'animation d'ouverture des fiches.
    const r = { width: stage.clientWidth, height: stage.clientHeight };
    if (!r.width) return;
    const pad = FULL.includes(kind) ? 0 : 14;
    const pick = pad ? Math.min : Math.max;
    box.style.transform = `translate(-50%, -50%) scale(${pick((r.width - pad * 2) / w, (r.height - pad * 2) / hh)})`;
  };
  new ResizeObserver(fit).observe(stage);
  seen.observe(box);
  stage.show = s => { box._url = demoUrl(kind, s); const f = box.firstChild; if (f) f.replaceWith(h('iframe', { src: box._url, tabIndex: -1, title: 'Aperçu' })); };
  return stage;
}

// =================================================================== bibliothèque

app.lib = { cat: 'all', q: '' };

const fold = s => tr(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function uniqueName(name) {
  const used = new Set(app.widgets.map(w => w.name));
  let out = name;
  for (let i = 2; used.has(out); i++) out = `${name} ${i}`;
  return out;
}

async function addFromLibrary(item, style) {
  closeSheet();
  try {
    await createWidget(item.kind, uniqueName(tr(item.name)), build(item, style));
    hud('Widget ajouté');
  } catch { hud('Ajout impossible', false); }
}

/** Fiche d'un élément : grand aperçu et choix du style avant d'ajouter. */
function libraryItemSheet(item) {
  let style = item.style;
  const stage = demoStage(item.kind, build(item));
  stage.classList.add('big');
  const row = h('div.style-row');
  const draw = () => row.replaceChildren(...Object.entries(STYLES).map(([id, s]) =>
    h(`button.style-chip${id === style ? '.on' : ''}`, { 'aria-pressed': String(id === style), onclick: () => { style = id; stage.show(build(item, id)); draw(); } },
      h('i', { style: `background:linear-gradient(135deg, ${s.bg} 50%, ${s.accent} 50%)` }), h('span', {}, s.name))));
  if (item.style) draw();
  sheet({
    title: item.name, desc: item.desc, width: 760,
    body: h('div.item-sheet', {}, stage, item.style && row, h('small', {}, `Taille conseillée : ${KINDS[item.kind].size}`)),
    foot: [h('span.grow'), h('button.btn', { onclick: closeSheet }, 'Annuler'), h('button.btn.primary', { onclick: () => addFromLibrary(item, style) }, 'Ajouter')],
  });
}

function packSheet(pack) {
  const on = new Set(pack.kinds);
  const add = h('button.btn.primary');
  const label = () => { add.textContent = tr(`Ajouter ${on.size} widgets`); add.disabled = !on.size; };
  add.onclick = async () => {
    closeSheet();
    try {
      let first;
      for (const kind of pack.kinds.filter(k => on.has(k))) {
        const w = await api('/api/widgets', 'POST', { kind, name: uniqueName(`${tr(KINDS[kind].label)} · ${tr(pack.name)}`), settings: packSettings(pack, kind) });
        app.widgets.push(w);
        first ||= w;
      }
      location.hash = `#/w/${first.id}`;
      hud('Pack ajouté');
    } catch { renderSidebar(); hud('Ajout impossible', false); }
  };
  label();
  sheet({
    title: `Pack ${tr(pack.name)}`, desc: 'Le même style partout. Décoche ce dont tu n\'as pas besoin.', width: 860,
    body: h('div.pack-grid', {}, pack.kinds.map(kind => h('label.pack-item', {}, demoStage(kind, packSettings(pack, kind)),
      h('span', {}, h('input', { type: 'checkbox', checked: true, onchange: e => { on[e.target.checked ? 'add' : 'delete'](kind); label(); } }), h('b', {}, KINDS[kind].label))))),
    foot: [h('span.grow'), h('button.btn', { onclick: closeSheet }, 'Annuler'), add],
  });
}

function renderLibrary() {
  const L = app.lib;
  const results = h('div.lib-results');
  const card = item => h('div.lib-card', {},
    h('button.lib-open', { title: 'Voir et choisir le style', onclick: () => libraryItemSheet(item) }, demoStage(item.kind, build(item))),
    h('div.lib-info', {}, h('div', {}, h('b', {}, item.name), h('small', {}, item.desc)),
      h('button.btn.sm', { onclick: () => addFromLibrary(item), 'aria-label': `${tr('Ajouter')} : ${tr(item.name)}` }, 'Ajouter')));
  const section = (title, body) => [h('h2.lib-title', {}, title), body];

  const draw = () => {
    const words = fold(L.q).split(/\s+/).filter(Boolean);
    const match = x => { const hay = [x.name, x.desc, KINDS[x.kind].label, CATEGORIES[x.cat], STYLES[x.style]?.name || '', x.tags].map(fold).join(' '); return words.every(w => hay.includes(w)); };
    const list = LIBRARY.filter(x => (L.cat === 'all' || x.cat === L.cat) && match(x));
    const out = [];
    if (L.cat === 'packs' || (L.cat === 'all' && !words.length)) {
      out.push(...section('Packs assortis', h('div.lib-grid.packs', {}, PACKS.map(p => h('div.lib-card', {},
        h('button.lib-open', { title: 'Voir le pack', onclick: () => packSheet(p) }, h('div.pack-shot', {}, demoStage('scene', { ...packSettings(p, 'scene'), countdown: false, subtitle: '' }), demoStage('alerts', packSettings(p, 'alerts')))),
        h('div.lib-info', {}, h('div', {}, h('b', {}, p.name), h('small', {}, p.desc)), h('button.btn.sm', { onclick: () => packSheet(p) }, 'Voir…')))))));
    }
    if (L.cat !== 'packs') {
      for (const [cat, label] of Object.entries(CATEGORIES)) {
        const items = list.filter(x => x.cat === cat);
        if (items.length) out.push(...section(label, h('div.lib-grid', {}, items.map(card))));
      }
    }
    if (!out.length) out.push(h('div.empty', {}, h('h2', {}, 'Aucun résultat'), h('p', {}, 'Essaie un autre mot, ou pars d\'un widget vierge.'),
      h('button.btn', { onclick: () => { L.q = ''; L.cat = 'all'; renderLibrary(); } }, 'Tout afficher')));
    results.replaceChildren(...out);
  };

  const scope = h('div.scope', { role: 'tablist' });
  const drawScope = () => scope.replaceChildren(...Object.entries({ all: 'Tout', packs: 'Packs', ...CATEGORIES }).map(([k, l]) =>
    h(`button${k === L.cat ? '.on' : ''}`, { role: 'tab', 'aria-selected': String(k === L.cat), onclick: () => { L.cat = k; drawScope(); draw(); $('.page').scrollTop = 0; } }, l)));
  drawScope();
  draw();

  const blank = h('button.btn', {
    onclick: e => menu(e.currentTarget, [
      { label: 'Widget vierge (HTML, CSS, JS)', icon: 'code', run: () => createWidget('custom', uniqueName(tr('Personnalisé'))) },
      '-',
      { label: 'Importer un widget…', icon: 'import', run: importWidget },
      { label: 'Widget StreamElements…', icon: 'code', run: importSESheet },
    ]),
  }, icon('import'), 'Vierge ou importé');

  let t;
  setMain(
    h('div.lib-bar', {},
      h('div.lib-head', {}, h('h1', {}, 'Bibliothèque'), h('span.grow'),
        h('label.search', {}, icon('search'), h('input', { type: 'text', value: L.q, placeholder: 'Rechercher un widget', oninput: e => { L.q = e.target.value; clearTimeout(t); t = setTimeout(draw, 150); } })), blank),
      scope),
    h('div.page', {}, h('div.page-inner.lib', {}, results)));
}

/** Nom de fichier d'une adresse de média (un « % » isolé ne fait pas échouer l'affichage). */
function mediaName(url) {
  const n = url.split('/').pop();
  try { return decodeURIComponent(n); } catch { return n; }
}

function mediaUrls(settings) {
  return [...new Set((JSON.stringify(settings).match(/\/media\/[^"\\]+/g) || []))];
}

async function exportWidget(w) {
  const media = {};
  for (const url of mediaUrls(w.settings)) {
    try {
      const blob = await (await fetch(url)).blob();
      media[url] = await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
    } catch {}
  }
  try {
    const r = await api(`/api/widgets/${w.id}/export`, 'POST', { media });
    hud('Exporté dans Téléchargements › Relais');
    return r;
  } catch { hud('Export impossible', false); }
}

function importWidget() {
  const input = h('input', { type: 'file', accept: '.json,application/json' });
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const se = !data.widget && detectSE([{ path: file.name, text: JSON.stringify(data) }]);
      if (se) { closeSheet(); await createFromSE(se, file.name.replace(/\.json$/i, '')); return; }
      if (!data.widget || !KINDS[data.widget.kind]) throw new Error('format');
      let json = JSON.stringify(data.widget.settings || {});
      for (const [url, dataUrl] of Object.entries(data.media || {})) {
        // Seulement un média contenu dans le fichier, jamais une adresse.
        if (!/^data:/i.test(dataUrl)) continue;
        const blob = await (await fetch(dataUrl)).blob();
        const name = mediaName(url);
        const res = await api(`/api/media/${encodeURIComponent(name)}`, 'POST', blob);
        json = json.split(JSON.stringify(url).slice(1, -1)).join(res.url);
      }
      closeSheet();
      await createWidget(data.widget.kind, data.widget.name || KINDS[data.widget.kind].label, JSON.parse(json));
      hud('Widget importé');
    } catch { hud('Ce fichier n\'est pas un widget Relais', false); }
  };
  input.click();
}

async function duplicateWidget(w) {
  await createWidget(w.kind, tr(`${w.name} (copie)`), structuredClone(w.settings));
  hud('Widget dupliqué');
}

async function deleteWidget(w) {
  const ok = await confirmSheet(`Supprimer « ${w.name} » ?`, 'Son URL ne fonctionnera plus dans OBS ou Meld. Les médias restent dans la médiathèque.', 'Supprimer');
  if (!ok) return;
  clearTimeout(saveTimers[w.id]);
  await api(`/api/widgets/${w.id}`, 'DELETE');
  app.widgets = app.widgets.filter(x => x.id !== w.id);
  location.hash = app.widgets[0] ? `#/w/${app.widgets[0].id}` : '#/';
  route();
}

// =================================================================== widgets StreamElements

const isPlain = v => v && typeof v === 'object' && !Array.isArray(v);
const tryParse = t => { try { return JSON.parse(t); } catch { return undefined; } };
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SE_TEXT = /\.(html?|css|js|json|txt)$/i;
const SE_MEDIA = /\.(png|jpe?g|gif|webp|svg|apng|avif|mp3|ogg|wav|m4a|webm|mp4|ttf|otf|woff2?)$/i;

function parseFields(s) {
  if (isPlain(s.fields)) return { fields: s.fields };
  const raw = String(s.fields || '').trim();
  if (!raw) return { fields: {} };
  const f = tryParse(raw);
  if (f === undefined) { try { JSON.parse(raw); } catch (e) { return { error: e.message }; } }
  return isPlain(f) ? { fields: f } : { error: 'Les Fields doivent être un objet JSON : { "nom": { "type": … } }' };
}

const numOr = (v, d) => (v === undefined || v === '' || isNaN(Number(v)) ? d : Number(v));

function seMedia(data, key, f, label, accept) {
  if (!f.multiple) return field(data, key, { label, type: 'media', accept });
  const tmp = { v: Array.isArray(data[key]) ? data[key][0] || '' : data[key] || '' };
  return field(tmp, 'v', { label, sub: 'Plusieurs fichiers', type: 'media', accept, onChange: v => { data[key] = v ? [v] : []; scheduleSave(); } });
}

/** Un réglage StreamElements (type de « Fields ») converti en contrôle Relais. */
function seField(data, key, f) {
  if (!(key in data)) data[key] = f.value ?? (f.type === 'checkbox' ? false : '');
  const label = f.label || key;
  switch (f.type) {
    case 'checkbox': return field(data, key, { label, type: 'toggle' });
    case 'colorpicker': return field(data, key, { label, type: 'color' });
    case 'number': return field(data, key, { label, type: 'number', min: numOr(f.min, undefined), max: numOr(f.max, undefined), step: numOr(f.step, 1) });
    case 'slider': return field(data, key, { label, type: 'range', min: numOr(f.min, 0), max: numOr(f.max, 100), step: numOr(f.step, 1) });
    case 'dropdown': return field(data, key, { label, type: 'select', options: isPlain(f.options) ? f.options : {} });
    case 'image-input': case 'video-input': return seMedia(data, key, f, label, 'image');
    case 'sound-input': case 'audio-input': return seMedia(data, key, f, label, 'audio');
    case 'googleFont': case 'fontpicker': return field(data, key, { label, sub: 'Police Google ou installée', placeholder: 'Roboto' });
    case 'textarea': return field(data, key, { label, type: 'textarea' });
    case 'button':
      return h('div.cell', {}, h('div.lbl', {}, label),
        h('div.ctl', {}, h('button.btn.sm', { onclick: () => api('/api/se/button', 'POST', { id: app.current.id, field: key, value: f.value ?? '' }).catch(() => hud('Action impossible', false)) }, icon('play'), 'Envoyer')));
    default: return field(data, key, { label, placeholder: f.placeholder });
  }
}

function seFieldsForm(s) {
  if (!isPlain(s.data)) s.data = {};
  const { fields, error } = parseFields(s);
  if (error) return group('Réglages', [h('div.cell', {}, h('div.lbl', {}, 'Les Fields contiennent une erreur', h('small', {}, error)))], 'Corrige-les dans l\'onglet Code.');
  const groups = new Map();
  for (const [key, f] of Object.entries(fields)) {
    if (!isPlain(f) || f.type === 'hidden') continue;
    const g = f.group || 'Réglages';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(seField(s.data, key, f));
  }
  if (!groups.size) return group('Réglages', [h('div.cell', {}, h('div.lbl', {}, 'Aucun réglage', h('small', {}, 'Ce widget ne définit pas de Fields.')))]);
  const out = [];
  for (const [g, cells] of groups) out.push(...group(g, cells));
  out.push(h('div.group-foot', {}, 'Ces réglages viennent des « Fields » du widget. Chaque modification recharge le widget.'));
  return out;
}

function codeCell(obj, key, opts = {}) {
  const w = app.current;
  const err = h('small.err');
  const ta = h('textarea.code', {
    value: opts.get ? opts.get() : (obj[key] ?? ''), spellcheck: false, placeholder: opts.placeholder || '',
    oninput: e => {
      const v = e.target.value;
      remember(`code:${key}`);
      const msg = opts.set ? opts.set(v) : ((obj[key] = v), '');
      err.textContent = msg || '';
      if (msg && !opts.saveAnyway) return;
      scheduleSave(w, 700);
    },
  });
  ta.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end');
    ta.dispatchEvent(new Event('input'));
  });
  if (opts.get) { const m = opts.check?.(ta.value); if (m) err.textContent = m; }
  return h('div.cell.stack', {}, err, h('div.ctl', {}, ta));
}

function seCodeForm(s) {
  const jsonErr = v => { if (!v.trim()) return ''; try { JSON.parse(v); return ''; } catch (e) { return 'JSON invalide : ' + e.message; } };
  return [
    ...group('HTML', [codeCell(s, 'html', { placeholder: '<div id="app"></div>' })]),
    ...group('CSS', [codeCell(s, 'css', { placeholder: 'body { color: {{textColor}}; }' })]),
    ...group('JS', [codeCell(s, 'js', { placeholder: "window.addEventListener('onEventReceived', obj => { … });" })],
      'Même environnement que StreamElements : onWidgetLoad, onEventReceived, onSessionUpdate, SE_API, et jQuery. Les {{champ}} sont remplacés par la valeur du réglage.'),
    ...group('Fields (JSON)', [codeCell(s, 'fields', {
      get: () => (isPlain(s.fields) ? JSON.stringify(s.fields, null, 2) : s.fields || ''),
      set: v => { s.fields = v; return jsonErr(v); }, check: jsonErr, saveAnyway: true,
    })], 'La liste des réglages affichés dans l\'onglet Réglages.'),
    ...group('Data (JSON)', [codeCell(s, 'data', {
      get: () => JSON.stringify(s.data || {}, null, 2),
      set: v => { const m = jsonErr(v); if (!m) s.data = v.trim() ? JSON.parse(v) : {}; return m || (isPlain(s.data) ? '' : 'Data doit être un objet JSON'); },
    })], 'Les valeurs des réglages, modifiées aussi par l\'onglet Réglages.'),
  ];
}

/** Repère HTML, CSS, JS, Fields et Data parmi des fichiers texte (zip, dossier ou fichiers). */
function detectSE(texts) {
  for (const t of texts) {
    const j = /\.(json|txt)$/i.test(t.path) ? tryParse(t.text) : undefined;
    if (isPlain(j) && !j.widget && ['html', 'css', 'js'].some(k => typeof j[k] === 'string')) {
      return {
        html: j.html || '', css: j.css || '', js: j.js || '',
        fields: typeof j.fields === 'string' ? j.fields : JSON.stringify(j.fields || {}, null, 2),
        data: typeof j.data === 'string' ? (tryParse(j.data) || {}) : (isPlain(j.data) ? j.data : {}),
        name: j.name || j.widgetName || j.title || '',
      };
    }
  }
  const base = p => p.split('/').pop().toLowerCase();
  const pick = (test, preferred) => texts
    .filter(t => test(base(t.path)))
    .sort((a, b) => (preferred.test(base(b.path)) - preferred.test(base(a.path))) || (a.path.split('/').length - b.path.split('/').length))[0];
  const PREF = /^(widget|index|main|script|style|html|css|js)\./;
  const html = pick(n => /\.html?$/.test(n), PREF) || pick(n => /html/.test(n) && n.endsWith('.txt'), PREF);
  const css = pick(n => n.endsWith('.css'), PREF) || pick(n => /css/.test(n) && n.endsWith('.txt'), PREF);
  const js = pick(n => n.endsWith('.js') && !n.endsWith('.min.js'), PREF)
    || pick(n => /(^|[^a-z])js([^a-z]|$)/.test(n) && n.endsWith('.txt'), PREF) || pick(n => n.endsWith('.js'), PREF);
  const isFieldsObj = o => isPlain(o) && Object.values(o).some(v => isPlain(v) && 'type' in v);
  const jsons = texts.filter(t => /\.(json|txt)$/i.test(t.path)).map(t => ({ t, n: base(t.path), o: tryParse(t.text) })).filter(x => isPlain(x.o));
  const fields = jsons.find(x => /field/.test(x.n) && isFieldsObj(x.o)) || jsons.find(x => isFieldsObj(x.o));
  const data = jsons.find(x => x !== fields && /data/.test(x.n)) || jsons.find(x => x !== fields && !isFieldsObj(x.o) && !/package|manifest|config/.test(x.n));
  if (!html && !css && !js) return null;
  return { html: html?.text || '', css: css?.text || '', js: js?.text || '', fields: fields ? fields.t.text : '{}', data: data ? data.o : {} };
}

/** Remplace les chemins des médias du widget par leur adresse dans la médiathèque. */
function rewriteMedia(str, media) {
  for (const m of [...media].sort((a, b) => b.path.length - a.path.length)) {
    const segs = m.path.split('/');
    const names = [m.path, segs.slice(1).join('/'), segs.pop()].filter((v, i, a) => v && a.indexOf(v) === i);
    for (const n of names) str = str.replace(new RegExp(`(["'(\\s=])(?:\\./)?${escRe(n)}(?=["')\\s?#])`, 'g'), `$1${m.url}`);
  }
  return str;
}

async function createFromSE(p, fallback) {
  const def = tryParse(p.fields || '{}');
  const name = p.name || (isPlain(p.data) && p.data.widgetName) || def?.widgetName?.value || fallback || 'Widget StreamElements';
  await createWidget('custom', String(name), { html: p.html || '', css: p.css || '', js: p.js || '', fields: String(p.fields || '').trim() ? p.fields : '{}', data: isPlain(p.data) ? p.data : {} });
  hud('Widget importé');
}

async function importSEFiles(files, status) {
  const texts = [], media = [];
  let fallback = '';
  status.textContent = tr('Import en cours…');
  for (const f of files) {
    const path = (f.webkitRelativePath || f.name).replace(/\\/g, '/');
    if (/\.zip$/i.test(f.name)) {
      fallback ||= f.name.replace(/\.zip$/i, '');
      const r = await fetch('/api/import/zip', { method: 'POST', body: f });
      if (!r.ok) throw new Error(await r.text());
      const j = await r.json();
      texts.push(...j.texts);
      media.push(...j.media);
    } else if (SE_TEXT.test(f.name)) {
      texts.push({ path, text: (await f.text()).replace(/^﻿/, '') });
    } else if (SE_MEDIA.test(f.name)) {
      const res = await api(`/api/media/${encodeURIComponent(f.name)}`, 'POST', f);
      media.push({ path, url: res.url });
    }
    if (!fallback && f.webkitRelativePath) fallback = f.webkitRelativePath.split('/')[0];
  }
  const p = detectSE(texts);
  if (!p) throw new Error('Aucun fichier de widget reconnu : il faut au moins un HTML, un CSS ou un JS.');
  if (media.length) {
    for (const k of ['html', 'css', 'js', 'fields']) p[k] = rewriteMedia(p[k], media);
    p.data = tryParse(rewriteMedia(JSON.stringify(p.data), media)) || p.data;
  }
  closeSheet();
  await createFromSE(p, fallback);
}

function importSESheet() {
  const status = h('div', { style: 'font-size:12.5px;color:var(--text2);min-height:18px;text-align:center' });
  const run = async files => {
    if (!files.length) return;
    try { await importSEFiles(files, status); }
    catch (e) { status.textContent = tr(e.message || 'Import impossible'); status.style.color = 'var(--red, #ff453a)'; }
  };
  const fileIn = h('input', { type: 'file', multiple: true, style: 'display:none', onchange: () => { const f = [...fileIn.files]; fileIn.value = ''; run(f); } });
  const dirIn = h('input', { type: 'file', style: 'display:none', onchange: () => { const f = [...dirIn.files]; dirIn.value = ''; run(f); } });
  dirIn.setAttribute('webkitdirectory', '');
  const drop = h('div.dropzone', { style: 'margin:0;padding:26px' },
    h('div', { style: 'font-size:28px;opacity:.6' }, icon('import')),
    h('b', { style: 'display:block;color:var(--text)' }, 'Dépose ici le .zip ou les fichiers du widget'),
    h('small', {}, 'HTML, CSS, JS, fields.json, data.json, images, sons, polices…'),
    h('div', { style: 'display:flex;gap:8px;justify-content:center;margin-top:12px' },
      h('button.btn.sm', { onclick: () => fileIn.click() }, 'Choisir des fichiers…'),
      h('button.btn.sm', { onclick: () => dirIn.click() }, icon('folder'), 'Choisir un dossier…')));
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); run([...e.dataTransfer.files]); };
  sheet({
    title: 'Importer un widget StreamElements',
    desc: 'Les widgets personnalisés (« Custom widget ») de StreamElements fonctionnent dans Relais : il leur fournit le même environnement, branché sur Streamer.bot.',
    width: 620,
    body: h('div', { style: 'display:grid;gap:12px' }, drop, fileIn, dirIn, status,
      h('small', { style: 'color:var(--text3);line-height:1.45' }, 'Un widget reste la propriété de son créateur : importe seulement ceux que tu as le droit d\'utiliser (achetés, offerts ou gratuits).')),
    foot: [h('button.btn', { onclick: pasteSESheet }, icon('code'), 'Coller le code…'), h('span.grow'), h('button.btn', { onclick: closeSheet }, 'Annuler')],
  });
}

function pasteSESheet() {
  const s = { html: '', css: '', js: '', fields: '', data: '' };
  const name = h('input', { type: 'text', placeholder: 'Nom du widget' });
  const cell = (k, label, ph) => h('label', { style: 'display:grid;gap:4px' }, h('b', { style: 'font-size:12px' }, label),
    h('textarea.code', { spellcheck: false, placeholder: ph, style: 'min-height:90px', oninput: e => { s[k] = e.target.value; } }));
  sheet({
    title: 'Coller le code d\'un widget',
    desc: 'Dans l\'éditeur StreamElements, copie chaque onglet (HTML, CSS, JS, Fields, Data) dans la case correspondante. Une case peut rester vide.',
    width: 760,
    body: h('div', { style: 'display:grid;gap:10px;max-height:60vh;overflow:auto;padding-right:4px' }, name,
      cell('html', 'HTML', '<div class="main">…</div>'), cell('css', 'CSS', '.main { … }'), cell('js', 'JS', "window.addEventListener('onWidgetLoad', …)"),
      cell('fields', 'Fields (JSON)', '{ "couleur": { "type": "colorpicker", "label": "Couleur", "value": "#fff" } }'), cell('data', 'Data (JSON)', '{ "couleur": "#a970ff" }')),
    foot: [h('span.grow'), h('button.btn', { onclick: closeSheet }, 'Annuler'), h('button.btn.primary', {
      onclick: async () => {
        let data = {};
        if (s.data.trim()) { data = tryParse(s.data); if (!isPlain(data)) return hud('Data : JSON invalide', false); }
        if (s.fields.trim() && !isPlain(tryParse(s.fields))) return hud('Fields : JSON invalide', false);
        if (!s.html.trim() && !s.css.trim() && !s.js.trim()) return hud('Colle au moins le HTML, le CSS ou le JS', false);
        closeSheet();
        await createFromSE({ ...s, data, name: name.value.trim() });
      },
    }, 'Importer')],
  });
}

// =================================================================== enregistrement & annuler

// Un minuteur par widget : passer vite à un autre widget ne perd pas la dernière modification.
const saveTimers = {};
function scheduleSave(w = app.current, delay = 200) {
  if (!w) return;
  if (w === app.current) setGlow(colorOf(w));
  clearTimeout(saveTimers[w.id]);
  saveTimers[w.id] = setTimeout(() => api(`/api/widgets/${w.id}`, 'PUT', { name: w.name, settings: w.settings }).catch(() => hud('Échec de l\'enregistrement', false)), delay);
  updateUndoButtons();
}

function hist(w = app.current) {
  return (app.history[w.id] ||= { undo: [], redo: [], last: 0, key: '' });
}

/** Mémorise l'état avant une modification (les modifications rapides d'un même réglage sont regroupées). */
function remember(key) {
  const w = app.current;
  if (!w) return;
  const hs = hist(w);
  const now = Date.now();
  if (hs.key === key && now - hs.last < 900) { hs.last = now; return; }
  hs.undo.push(JSON.stringify(w.settings));
  if (hs.undo.length > 100) hs.undo.shift();
  hs.redo = [];
  hs.last = now;
  hs.key = key;
}

function undo(redo = false) {
  const w = app.current;
  if (!w) return;
  const hs = hist(w);
  const from = redo ? hs.redo : hs.undo;
  const to = redo ? hs.undo : hs.redo;
  if (!from.length) return;
  to.push(JSON.stringify(w.settings));
  w.settings = JSON.parse(from.pop());
  hs.key = '';
  scheduleSave();
  renderInspector();
  hud(redo ? 'Rétabli' : 'Annulé');
}

function updateUndoButtons() {
  const w = app.current;
  if (!w) return;
  const hs = hist(w);
  const u = $('#undo-btn'), r = $('#redo-btn');
  if (u) u.disabled = !hs.undo.length;
  if (r) r.disabled = !hs.redo.length;
}

document.addEventListener('keydown', e => {
  if (!e.ctrlKey || !app.current) return;
  const k = e.key.toLowerCase();
  const inText = ['TEXTAREA', 'INPUT'].includes(document.activeElement?.tagName) && document.activeElement.type !== 'range' && document.activeElement.type !== 'checkbox';
  if (inText) return; // laisse l'annulation native des champs texte
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(false); }
  else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); undo(true); }
});

// =================================================================== contrôles de formulaire

const RELAIS_FONTS = ['Outfit', 'Poppins', 'Nunito', 'Space Grotesk', 'Fredoka', 'Bebas Neue', 'Luckiest Guy', 'Orbitron', 'Playfair Display', 'Caveat', 'Pacifico', 'Press Start 2P', 'VT323'];
const SYSTEM_FONTS = ['Segoe UI', 'Segoe UI Variable Display', 'Bahnschrift', 'Arial', 'Arial Black', 'Calibri', 'Cambria', 'Candara', 'Comic Sans MS', 'Consolas', 'Corbel', 'Franklin Gothic Medium', 'Georgia', 'Impact', 'Segoe Print', 'Segoe Script', 'Tahoma', 'Trebuchet MS', 'Verdana'];
const ANIMS = { pop: 'Pop', fade: 'Fondu', zoom: 'Zoom', 'slide-up': 'Glisse vers le haut', 'slide-down': 'Glisse vers le bas', 'slide-left': 'Glisse vers la gauche', 'slide-right': 'Glisse vers la droite', bounce: 'Rebond', none: 'Aucune' };
const WEIGHTS = { 400: 'Normale', 600: 'Semi-grasse', 700: 'Grasse', 800: 'Très grasse', 900: 'Noire' };
let userFonts = [];

const isMedia = (url, re) => re.test(url || '');
const VIDEO = /\.(webm|mp4|mov|m4v)(\?|$)/i;
const IMAGE = /\.(png|jpe?g|gif|webp|svg|avif|apng)(\?|$)/i;
const AUDIO = /\.(mp3|wav|ogg|m4a|aac|flac|opus)(\?|$)/i;
const FONT = /\.(ttf|otf|woff2?)(\?|$)/i;

function mediaThumb(url) {
  if (!url) return h('div.thumb', {}, icon('photo'));
  if (isMedia(url, IMAGE)) return h('div.thumb', {}, h('img', { src: url }));
  if (isMedia(url, VIDEO)) return h('div.thumb', {}, h('video', { src: url, muted: true, autoplay: true, loop: true }));
  if (isMedia(url, AUDIO)) return h('div.thumb', { title: 'Écouter', onclick: () => new Audio(url).play() }, icon('music'));
  if (isMedia(url, FONT)) return h('div.thumb', {}, icon('font'));
  return h('div.thumb', {}, icon('link'));
}

/**
 * Une ligne de réglage reliée à obj[key].
 * def : { label, sub, type, options, min, max, step, unit, accept, placeholder, stack, code, onChange }
 */
function field(obj, key, def) {
  const { label, sub, type = 'text', options, min, max, step = 1, unit = '', placeholder } = def;
  const set = v => { remember(`${key}:${label}`); obj[key] = v; scheduleSave(); def.onChange?.(v); };
  let ctl, stack = def.stack;
  switch (type) {
    case 'toggle':
      ctl = h('label.switch', {}, h('input', { type: 'checkbox', checked: !!obj[key], onchange: e => set(e.target.checked) }), h('span'));
      break;
    case 'range': {
      const out = h('output', {}, fmt(obj[key]) + unit);
      const paint = el => el.style.setProperty('--p', ((Number(el.value) - min) / (max - min)) * 100 + '%');
      const input = h('input', { type: 'range', min, max, step, value: obj[key], oninput: e => { paint(e.target); out.textContent = fmt(e.target.value) + unit; set(Number(e.target.value)); } });
      paint(input);
      ctl = h('div.slider', {}, input, out);
      break;
    }
    case 'number': {
      const clamp = v => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v));
      const input = h('input', { type: 'number', min, max, step, value: obj[key], onchange: e => { if (e.target.value === '') return set(''); const v = clamp(Number(e.target.value)); e.target.value = v; set(v); } });
      const bump = d => { const v = clamp(+((Number(input.value) || 0) + d * step).toFixed(4)); input.value = v; set(v); };
      ctl = h('div.stepper', {}, h('button', { onclick: () => bump(-1) }, '−'), input, h('button', { onclick: () => bump(1) }, '+'));
      break;
    }
    case 'color': {
      const well = h('span.well', { style: `background:${obj[key]}` });
      const text = h('input', { type: 'text', value: obj[key], spellcheck: false });
      const picker = h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(obj[key]) ? obj[key] : '#000000' });
      picker.oninput = e => { well.style.background = e.target.value; text.value = e.target.value; set(e.target.value); };
      text.onchange = e => { well.style.background = e.target.value; if (/^#[0-9a-f]{6}$/i.test(e.target.value)) picker.value = e.target.value; set(e.target.value); };
      well.append(picker);
      ctl = h('div.color', {}, text, well);
      break;
    }
    case 'select':
      ctl = h('select', { onchange: e => set(typeof obj[key] === 'number' ? Number(e.target.value) : e.target.value) },
        Object.entries(options).map(([v, l]) => h('option', { value: v, selected: String(obj[key]) === String(v) }, l)));
      break;
    case 'cards': {
      stack = true;
      const box = h('div.cards');
      const draw = () => box.replaceChildren(...Object.entries(options).map(([v, l]) => {
        const on = String(obj[key]) === String(v);
        return h(`button.card${on ? '.on' : ''}`, { 'aria-pressed': String(on), onclick: () => { set(v); draw(); } }, def.art(v), h('span', {}, l));
      }));
      draw();
      ctl = box;
      break;
    }
    case 'segment': {
      const seg = h('div.segmented');
      const draw = () => seg.replaceChildren(...Object.entries(options).map(([v, l]) =>
        h(`button${String(obj[key]) === String(v) ? '.on' : ''}`, { onclick: () => { set(typeof obj[key] === 'number' ? Number(v) : v); draw(); } }, l)));
      draw();
      ctl = seg;
      break;
    }
    case 'font': {
      const current = obj[key];
      const all = [...userFonts, ...RELAIS_FONTS, ...SYSTEM_FONTS];
      ctl = h('select', { onchange: e => set(e.target.value), style: 'max-width:200px' },
        !all.includes(current) && h('option', { value: current, selected: true }, current),
        userFonts.length && h('optgroup', { label: 'Tes polices' }, userFonts.map(f => h('option', { value: f, selected: f === current, style: `font-family:'${f}'` }, f))),
        h('optgroup', { label: tr('Polices de Relais') }, RELAIS_FONTS.map(f => h('option', { value: f, selected: f === current, style: `font-family:'${f}'` }, f))),
        h('optgroup', { label: 'Polices Windows' }, SYSTEM_FONTS.map(f => h('option', { value: f, selected: f === current }, f))));
      break;
    }
    case 'textarea':
      stack = true;
      ctl = h('textarea', { value: obj[key] ?? '', placeholder, className: def.code ? 'code' : '', spellcheck: !def.code, oninput: e => set(e.target.value) });
      if (def.vars) {
        const ta = ctl;
        ctl = h('div', { style: 'display:grid;gap:6px' }, ta, h('div.chips', {}, def.vars.map(v => h('button.chip', {
          title: 'Insérer', onclick: () => { ta.focus(); ta.setRangeText(v, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); },
        }, v))));
      }
      break;
    case 'media': {
      stack = false;
      const draw = () => {
        const url = obj[key];
        ctl.replaceChildren(
          mediaThumb(url),
          h(`span.mname${url ? '.set' : ''}`, { title: url || '' }, url ? mediaName(url) : (placeholder || 'Aucun')),
          h('button.btn.sm', { onclick: () => mediaPicker(def.accept, u => { set(u); draw(); }) }, 'Choisir…'),
          url && h('button.btn.plain.icon.sm', { title: 'Retirer', onclick: () => { set(''); draw(); } }, icon('x')));
      };
      ctl = h('div.media');
      draw();
      return h('div.cell', {}, h('div.lbl', { style: 'flex:none;width:96px' }, label, sub && h('small', {}, sub)), h('div.ctl', { style: 'flex:1' }, ctl));
    }
    default:
      ctl = h('input', { type: 'text', value: obj[key] ?? '', placeholder, oninput: e => set(e.target.value) });
  }
  return h(`div.cell${stack ? '.stack' : ''}`, {}, h('div.lbl', {}, label, sub && h('small', {}, sub)), h('div.ctl', {}, ctl));
}

// ----- petites images des choix
const art = (body, cls = '') => h(`span.art${cls}`, {}, body);
const pic = d => svg(`<svg viewBox="0 0 44 30" aria-hidden="true">${d}</svg>`);
const LAYOUT_ART = {
  stack: '<rect x="14" y="2" width="16" height="13" rx="3"/><rect class="l" x="8" y="19" width="28" height="3.5" rx="1.7"/><rect class="l" x="13" y="25" width="18" height="3" rx="1.5"/>',
  side: '<rect x="3" y="7" width="16" height="16" rx="3"/><rect class="l" x="23" y="10" width="18" height="3.5" rx="1.7"/><rect class="l" x="23" y="17" width="12" height="3" rx="1.5"/>',
  over: '<rect class="l" x="6" y="2" width="32" height="26" rx="4"/><rect x="11" y="11" width="22" height="3.5" rx="1.7"/><rect x="15" y="17" width="14" height="3" rx="1.5"/>',
  text: '<rect x="7" y="10" width="30" height="4" rx="2"/><rect class="l" x="12" y="17" width="20" height="3" rx="1.5"/>',
  bar: '<rect class="l" x="3" y="11" width="38" height="8" rx="4"/><rect x="3" y="11" width="24" height="8" rx="4"/>',
  ring: '<path class="l" d="M22 3a12 12 0 1 0 0 24 12 12 0 0 0 0-24zm0 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16z"/><path d="M22 3a12 12 0 1 1-11.4 15.7l3.8-1.2A8 8 0 1 0 22 7z"/>',
  none: '<rect class="l" x="15" y="13.5" width="14" height="3" rx="1.5"/>',
  confetti: '<rect x="7" y="6" width="6" height="4" rx="1" transform="rotate(20 10 8)"/><rect class="l" x="20" y="3" width="5" height="4" rx="1" transform="rotate(-25 22 5)"/><rect x="31" y="8" width="6" height="4" rx="1" transform="rotate(40 34 10)"/><circle class="l" cx="14" cy="18" r="2"/><rect x="22" y="15" width="6" height="4" rx="1" transform="rotate(-12 25 17)"/><circle cx="33" cy="23" r="2"/><rect class="l" x="8" y="23" width="6" height="4" rx="1" transform="rotate(30 11 25)"/>',
  hearts: '<path d="M22 26s-10-6-10-13a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 7-10 13-10 13z"/><path class="l" d="M36 11s-4-2.4-4-5.2a2.2 2.2 0 0 1 4-1.2 2.2 2.2 0 0 1 4 1.2c0 2.8-4 5.2-4 5.2z"/>',
  stars: '<path d="m21 5 3 6.3 6.900.9-5 4.8 1.2 6.9L21 20.5l-6.1 3.4 1.2-6.9-5-4.8 6.9-.9z"/><path class="l" d="m37 3 1.3 2.7 3 .4-2.2 2.100.5 3-2.6-1.5-2.6 1.500.5-3-2.2-2.1 3-.4z"/>',
};
const layoutArt = v => art(pic(LAYOUT_ART[v] || LAYOUT_ART.none));
const ANIM_NAMES = { pop: 'a-pop', fade: 'a-fade', zoom: 'a-zoom', bounce: 'a-bounce', 'slide-up': 'a-up', 'slide-down': 'a-down', 'slide-left': 'a-left', 'slide-right': 'a-right' };
const animArt = out => v => art(v === 'none' ? pic(LAYOUT_ART.none) : h('b', { style: `--a:${ANIM_NAMES[v]}${out ? ';animation-direction:reverse' : ''}` }));
const sceneArt = s => v => {
  const [a, b, c] = [s.color1, s.color2, s.color3];
  const el = art(null, '.bgart');
  el.style.background = {
    aurora: `radial-gradient(circle at 25% 20%, ${b}, transparent 60%), radial-gradient(circle at 85% 90%, ${c}, transparent 60%), ${a}`,
    gradient: `linear-gradient(135deg, ${a}, ${b}, ${c})`,
    dots: `radial-gradient(${b} 28%, transparent 32%) 0 0 / 11px 11px, ${a}`,
    stripes: `repeating-linear-gradient(45deg, ${a} 0 7px, ${b} 7px 14px)`,
    grid: `linear-gradient(${b} 1px, transparent 1px) 0 0 / 9px 9px, linear-gradient(90deg, ${b} 1px, transparent 1px) 0 0 / 9px 9px, ${a}`,
    image: 'url(/editor/scene.svg) center / cover',
    none: 'repeating-conic-gradient(var(--field) 0 25%, transparent 0 50%) 0 0 / 12px 12px',
  }[v];
  return el;
};
const frameArt = s => v => {
  const { accent: a, accent2: b } = s.style;
  const css = {
    gradient: `background:linear-gradient(var(--group),var(--group)) padding-box,linear-gradient(135deg,${a},${b}) border-box;border:3px solid transparent`,
    runner: `background:linear-gradient(var(--group),var(--group)) padding-box,conic-gradient(transparent 55%,${a}) border-box;border:3px solid transparent`,
    glow: `border:2px solid ${a};box-shadow:0 0 9px ${a}`, solid: `border:3px solid ${a}`, double: `border:4px double ${a}`,
    corners: `background:conic-gradient(from 90deg at 2px 2px,transparent 90deg,${a} 0) 0 0/100% 100%;background:linear-gradient(${a},${a}) 0 0/10px 2px,linear-gradient(${a},${a}) 0 0/2px 10px,linear-gradient(${a},${a}) 100% 0/10px 2px,linear-gradient(${a},${a}) 100% 0/2px 10px,linear-gradient(${a},${a}) 0 100%/10px 2px,linear-gradient(${a},${a}) 0 100%/2px 10px,linear-gradient(${a},${a}) 100% 100%/10px 2px,linear-gradient(${a},${a}) 100% 100%/2px 10px;background-repeat:no-repeat;border-radius:0`,
  }[v];
  return art(h('i', { style: `width:42px;height:28px;border-radius:6px;${css}` }));
};
const fmt = v => (Number(v) % 1 ? Number(v).toFixed(1) : v);

function group(title, cells, foot) {
  return [title && h('div.group-title', { 'data-k': title }, title), h('div.group', {}, cells), foot && h('div.group-foot', {}, foot)].filter(Boolean);
}

// =================================================================== médiathèque (sélecteur)

const ACCEPT = { image: [IMAGE, VIDEO], audio: [AUDIO], font: [FONT] };

async function mediaPicker(accept, onPick) {
  const grid = h('div.media-grid');
  const fileInput = h('input', {
    type: 'file', multiple: true, style: 'display:none',
    accept: { audio: 'audio/*', font: '.ttf,.otf,.woff,.woff2', image: 'image/*,video/*' }[accept] || '',
    onchange: async e => { const inp = e.target; await uploadFiles(inp.files); inp.value = ''; refresh(); },
  });
  async function refresh() {
    const list = (await api('/api/media')).filter(m => !accept || ACCEPT[accept].some(re => re.test(m.name)));
    grid.replaceChildren(...(list.length ? list.map(m => h('div.mtile.pick', { onclick: () => { closeSheet(); onPick(m.url); } },
      h('div.pic', {}, IMAGE.test(m.name) ? h('img', { src: m.url, loading: 'lazy' }) : VIDEO.test(m.name) && accept !== 'audio' ? h('video', { src: m.url, muted: true, autoplay: true, loop: true }) : icon(AUDIO.test(m.name) ? 'music' : 'font')),
      h('div.info', {}, h('div', {}, m.name), h('small', {}, fmtSize(m.size)))))
      : [h('div.feed-empty', { style: 'grid-column:1/-1' }, 'Rien ici pour l\'instant. Importe des fichiers depuis ton PC.')]));
  }
  sheet({
    title: { image: 'Choisir une image ou une vidéo', audio: 'Choisir un son', font: 'Choisir une police' }[accept] || 'Choisir un fichier',
    width: 760,
    body: grid,
    foot: [h('button.btn', { onclick: () => fileInput.click() }, icon('upload'), 'Importer…'), fileInput, h('span.grow'), h('button.btn', { onclick: closeSheet }, 'Annuler')],
  });
  refresh();
}

async function uploadFiles(files) {
  let n = 0;
  for (const f of files) {
    try { await api(`/api/media/${encodeURIComponent(f.name)}`, 'POST', f); n++; }
    catch { hud(`Échec de l'import : ${f.name}`, false); }
  }
  if (n) hud(n > 1 ? `${n} fichiers importés` : 'Fichier importé');
  await loadUserFonts();
}

async function loadUserFonts() {
  try {
    const list = await api('/api/media');
    userFonts = list.filter(m => FONT.test(m.name)).map(m => m.name.replace(/\.[^.]+$/, '').replace(/'/g, ''));
    let st = $('#user-fonts');
    if (!st) { st = h('style', { id: 'user-fonts' }); document.head.append(st); }
    st.textContent = list.filter(m => FONT.test(m.name)).map(m => `@font-face{font-family:'${m.name.replace(/\.[^.]+$/, '').replace(/'/g, '')}';src:url('${m.url}')}`).join('');
  } catch {}
}

// =================================================================== formulaires par type

const textStyleGroups = st => [
  ...group('Texte', [
    field(st, 'font', { label: 'Police', type: 'font' }),
    field(st, 'weight', { label: 'Graisse', type: 'select', options: WEIGHTS }),
    field(st, 'size', { label: 'Taille', type: 'range', min: 10, max: 200, unit: ' px' }),
    field(st, 'align', { label: 'Alignement', type: 'segment', options: { left: 'Gauche', center: 'Centre', right: 'Droite' } }),
    field(st, 'color', { label: 'Couleur', type: 'color' }),
    field(st, 'accent', { label: 'Couleur des valeurs', type: 'color' }),
    field(st, 'accent2', { label: 'Deuxième couleur', sub: 'Dégradés', type: 'color' }),
    field(st, 'shadow', { label: 'Ombre portée', type: 'toggle' }),
  ]),
  ...group('Fond', [
    field(st, 'bg', { label: 'Afficher un fond', type: 'toggle' }),
    field(st, 'bgColor', { label: 'Couleur', type: 'color' }),
    field(st, 'bgOpacity', { label: 'Opacité', type: 'range', min: 0, max: 100, unit: ' %' }),
    field(st, 'radius', { label: 'Arrondi', type: 'range', min: 0, max: 99, unit: ' px' }),
    field(st, 'padding', { label: 'Marge intérieure', type: 'range', min: 0, max: 60, unit: ' px' }),
  ]),
];

const cssGroup = (s, hint) => group('CSS personnalisé', [field(s, 'css', { label: 'Règles CSS', type: 'textarea', code: true, placeholder: '.title { letter-spacing: 2px; }' })], hint);

// ----- placement du texte d'une alerte dans l'aperçu (voir alerts.js)

/** Réglages déplacés : ceux d'un événement (kind), sinon ceux de tout le widget. */
const posOf = kind => (kind ? app.current.settings.kinds[kind] : app.current.settings.style);

const postPlace = ev => $('.frame iframe')?.contentWindow.postMessage({ relais: 'place', ev }, location.origin);

/** Pendant qu'on règle un widget d'alertes, l'alerte reste affichée sur la scène, immobile et déplaçable. */
function holdAlert(force) {
  const w = app.current;
  if (w?.kind !== 'alerts' || app.playing) return;
  const kinds = w.settings.kinds;
  let k = app.ui.alertKind;
  // Hors de l'onglet Événements, le texte déplacé est celui de toutes les alertes.
  if (app.ui.tab !== 'Événements' && kinds[k].ownPos) k = Object.keys(kinds).find(x => !kinds[x].ownPos) || k;
  const same = app.placing?.ev.kind === k;
  const ev = same ? app.placing.ev : alertTest(k);
  app.placing = { ev, kind: kinds[k].ownPos ? k : null };
  if (!same || force) postPlace(ev);
}

/** Un test : l'alerte se joue en entier, puis la scène reprend l'alerte immobile. */
function playAlert() {
  app.placing = null;
  postPlace(null);
  const stage = $('.stage'), w = app.current;
  stage?.classList.add('playing');
  clearInterval(app.playing);
  let idle = 0;
  app.playing = setInterval(() => {
    const doc = $('.frame iframe')?.contentDocument;
    idle = doc?.querySelector('.alert') ? 0 : idle + 300;
    if (app.current === w && idle < 1500 + (Number(w.settings.style.gap) || 0) * 1000) return;
    clearInterval(app.playing);
    app.playing = null;
    stage?.classList.remove('playing');
    holdAlert();
  }, 300);
}

window.addEventListener('message', e => {
  if (e.origin !== location.origin || e.data?.relais !== 'moved' || !app.placing || e.source !== $('.frame iframe')?.contentWindow) return;
  const o = posOf(app.placing.kind);
  remember('textpos');
  o.textX = Number(e.data.x) || 0;
  o.textY = Number(e.data.y) || 0;
  for (const k of ['textX', 'textY']) { const c = $(`#pos-${k}`); if (c && c._kind === app.placing.kind) $('input', c).value = o[k]; }
  scheduleSave();
});

function textPosCells(kind) {
  const o = posOf(kind);
  const num = (key, def) => { const c = field(o, key, { type: 'number', step: 1, ...def }); c.id = `pos-${key}`; c._kind = kind; return c; };
  return [
    h('div.cell', {}, h('div.lbl', {}, h('small', {}, 'Glisse le texte directement sur l\'aperçu. Après un clic dessus, les flèches du clavier le déplacent aussi (Maj = 10 px).'))),
    num('textX', { label: 'Gauche / droite (px)', sub: 'Négatif = vers la gauche', min: -4000, max: 4000 }),
    num('textY', { label: 'Haut / bas (px)', sub: 'Négatif = vers le haut', min: -4000, max: 4000 }),
    num('textWidth', { label: 'Largeur maximale (px)', sub: '0 = automatique. Un texte plus long passe à la ligne', min: 0, max: 4000, step: 10 }),
    h('div.cell', {}, h('span.grow'), h('button.btn.sm', { onclick: () => { remember('posreset'); Object.assign(o, { textX: 0, textY: 0, textWidth: 0 }); scheduleSave(); renderInspector(); } }, icon('reset'), 'Remettre à 0')),
  ];
}

const ALERT_VARS = ['{user}', '{amount}', '{tier}', '{months}', '{recipient}', '{reward}', '{message}'];
/** Valeurs utiles à un événement ; pour le train de la hype, {user} est la personne qui a le plus contribué. */
const varsOf = kind => (isHype(kind) ? ['{level}', '{user}', '{total}', ...(kind === 'hypeend' ? [] : ['{percent}'])] : ALERT_VARS);

/** Récompenses déjà vues par Relais (vraies ou de test), proposées dans la saisie. */
app.rewards = [];
async function loadRewards() {
  try {
    const st = await api('/api/state?preview=1');
    app.rewards = st.rewards || [];
    const dl = document.getElementById('reward-list');
    if (dl) dl.replaceChildren(...app.rewards.map(r => h('option', { value: r })));
  } catch {}
}

function rewardVariants(k) {
  loadRewards();
  const list = h('datalist', { id: 'reward-list' }, app.rewards.map(r => h('option', { value: r })));
  const cards = k.variants.map((v, i) => {
    const name = field(v, 'reward', { label: 'Récompense', placeholder: 'Nom exact de la récompense' });
    name.querySelector('input').setAttribute('list', 'reward-list');
    name.querySelector('input').onchange = () => renderInspector();
    return h('div.group', { style: 'margin-bottom:10px' },
      h('div.cell', {}, h('div.lbl.variant-head', {}, h('b', {}, v.reward || 'Nouvelle récompense')),
        h('div.ctl', {},
          h('button.btn.sm', { onclick: () => sendTest({ kind: 'redeem', platform: 'twitch', user: pick(NAMES), reward: v.reward || tr('Récompense'), message: tr('Avec plaisir !') }) }, icon('play'), 'Tester'),
          h('button.btn.plain.sm.danger', { onclick: () => { remember('vdel'); k.variants.splice(i, 1); scheduleSave(); renderInspector(); } }, icon('trash'), 'Supprimer'))),
      name,
      field(v, 'text', { label: 'Texte (vide = texte de base)', type: 'textarea', vars: ALERT_VARS }),
      field(v, 'image', { label: 'Image', type: 'media', accept: 'image', placeholder: 'Celle de base' }),
      field(v, 'sound', { label: 'Son', type: 'media', accept: 'audio', placeholder: 'Celui de base' }),
      field(v, 'volume', { label: 'Volume (%)', sub: 'Vide = celui de base', type: 'number', min: 0, max: 100, step: 5 }),
      field(v, 'duration', { label: 'Durée (s)', sub: 'Vide = celle de base', type: 'number', min: 1, max: 120 }),
      field(v, 'textDelay', { label: 'Apparition du texte (s)', sub: 'Vide = celle de base', type: 'number', min: 0, max: 120, step: 0.5 }),
      field(v, 'textDuration', { label: 'Durée du texte (s)', sub: 'Vide = celle de base', type: 'number', min: 0, max: 120, step: 0.5 }));
  });
  return [
    list,
    h('div.group-title', {}, 'Alertes par récompense'),
    ...cards,
    h('button.btn', {
      style: 'width:100%', onclick: () => {
        remember('vadd');
        const used = new Set(k.variants.map(v => v.reward));
        k.variants.push({ reward: app.rewards.find(r => !used.has(r)) || '', text: '', image: '', sound: '', volume: '', duration: '', textDelay: '', textDuration: '' });
        scheduleSave(); renderInspector();
      },
    }, icon('plus'), 'Ajouter une récompense'),
    h('div.group-foot', {}, 'Un texte, une image, un son et une durée propres à chaque récompense. La liste propose les récompenses déjà utilisées sur ta chaîne ; tu peux aussi taper le nom exact.'),
  ];
}

const FORMS = {
  custom: s => ({
    'Réglages': () => seFieldsForm(s),
    'Code': () => seCodeForm(s),
  }),
  alerts: s => ({
    'Apparence': () => [
      ...group('Disposition', [
        field(s.style, 'layout', { label: 'Image', type: 'cards', art: layoutArt, options: { stack: 'Au-dessus', side: 'À gauche', over: 'Derrière', text: 'Aucune' }, onChange: () => renderInspector() }),
        s.style.layout === 'over' && field(s.style, 'overPos', { label: 'Position du texte', sub: 'Sur l\'image', type: 'segment', options: { top: 'En haut', center: 'Au centre', bottom: 'En bas' } }),
        field(s.style, 'imageSize', { label: 'Taille de l\'image', type: 'range', min: 40, max: 1000, step: 10, unit: ' px' }),
        field(s.style, 'icon', { label: 'Icône sans image', sub: 'Un cœur, une étoile… selon l\'événement', type: 'toggle' }),
        field(s.style, 'kicker', { label: 'Petit titre', sub: '« Nouveau follow », « Raid »…', type: 'toggle' }),
      ]),
      ...group('Position du texte', textPosCells(null), 'Pour toutes les alertes. Une alerte peut avoir sa propre position dans l\'onglet Événements.'),
      ...group('Fond', [
        field(s.style, 'card', { label: 'Afficher un fond', type: 'toggle' }),
        field(s.style, 'cardColor', { label: 'Couleur', type: 'color' }),
        field(s.style, 'cardOpacity', { label: 'Opacité', type: 'range', min: 0, max: 100, unit: ' %' }),
        field(s.style, 'cardRadius', { label: 'Arrondi', type: 'range', min: 0, max: 60, unit: ' px' }),
      ]),
      ...group('Titre', [
        field(s.style, 'font', { label: 'Police', type: 'font' }),
        field(s.style, 'weight', { label: 'Graisse', type: 'select', options: WEIGHTS }),
        field(s.style, 'size', { label: 'Taille', type: 'range', min: 14, max: 160, unit: ' px' }),
        field(s.style, 'color', { label: 'Couleur', type: 'color' }),
        field(s.style, 'accent', { label: 'Couleur des valeurs', sub: 'Pseudo, montant…', type: 'color' }),
        field(s.style, 'accent2', { label: 'Deuxième couleur', sub: 'Dégradés', type: 'color' }),
        field(s.style, 'shadow', { label: 'Ombre portée', type: 'toggle' }),
      ]),
      ...group('Message du viewer', [
        field(s.style, 'msgSize', { label: 'Taille', type: 'range', min: 10, max: 90, unit: ' px' }),
        field(s.style, 'msgColor', { label: 'Couleur', type: 'color' }),
      ]),
      ...group('Animation', [
        field(s.style, 'fx', { label: 'Particules', type: 'cards', art: layoutArt, options: { none: 'Aucune', confetti: 'Confettis', hearts: 'Cœurs', stars: 'Étoiles' } }),
        field(s.style, 'animIn', { label: 'Entrée', type: 'cards', art: animArt(), options: ANIMS }),
        field(s.style, 'animOut', { label: 'Sortie', type: 'cards', art: animArt(true), options: ANIMS }),
        field(s.style, 'speed', { label: 'Vitesse', type: 'range', min: 0.2, max: 2, step: 0.1, unit: ' s' }),
        field(s.style, 'gap', { label: 'Pause entre alertes', type: 'range', min: 0, max: 10, step: 0.5, unit: ' s' }),
      ]),
    ],
    'Événements': () => {
      const k = s.kinds[app.ui.alertKind];
      const info = ALERT_KINDS[app.ui.alertKind];
      const bar = h('div.kinds-bar', {}, Object.entries(ALERT_KINDS).map(([kind, inf]) =>
        h(`button.kind-pill${kind === app.ui.alertKind ? '.on' : ''}${s.kinds[kind].enabled ? '.enabled' : ''}`, { style: `--c:${EV_COLOR[kind]}`, 'aria-pressed': String(kind === app.ui.alertKind), title: s.kinds[kind].enabled ? null : 'Alerte désactivée', onclick: () => { app.ui.alertKind = kind; renderInspector(); } }, svg(glyph(kind)), inf.label)));
      const variants = app.ui.alertKind === 'redeem' ? rewardVariants(k) : info.amount ? [
        h('div.group-title', {}, 'Variantes'),
        ...k.variants.map((v, i) => h('div.group', { style: 'margin-bottom:10px' },
          h('div.cell', {}, h('div.lbl.variant-head', {}, 'À partir de',
            h('div.stepper', {}, h('input', { type: 'number', min: 0, value: v.min, onchange: e => { remember('vmin'); v.min = Number(e.target.value); scheduleSave(); } })),
            info.amount),
          h('div.ctl', {}, h('button.btn.plain.sm.danger', { onclick: () => { remember('vdel'); k.variants.splice(i, 1); scheduleSave(); renderInspector(); } }, icon('trash'), 'Supprimer'))),
          field(v, 'text', { label: 'Texte (vide = texte de base)', type: 'textarea', vars: varsOf(app.ui.alertKind) }),
          field(v, 'image', { label: 'Image', type: 'media', accept: 'image', placeholder: 'Celle de base' }),
          field(v, 'sound', { label: 'Son', type: 'media', accept: 'audio', placeholder: 'Celui de base' }),
          field(v, 'duration', { label: 'Durée (s)', sub: 'Vide = celle de base', type: 'number', min: 1, max: 120 }),
          field(v, 'textDelay', { label: 'Apparition du texte (s)', sub: 'Vide = celle de base', type: 'number', min: 0, max: 120, step: 0.5 }),
          field(v, 'textDuration', { label: 'Durée du texte (s)', sub: 'Vide = celle de base', type: 'number', min: 0, max: 120, step: 0.5 }))),
        h('button.btn', {
          style: 'width:100%', onclick: () => {
            remember('vadd');
            const last = k.variants.reduce((m, v) => Math.max(m, Number(v.min) || 0), 0);
            k.variants.push({ min: last ? (info.amount === 'niveaux' ? last + 1 : last * 2) : ({ bits: 1000, subs: 5, viewers: 50, mois: 12, niveaux: 3 }[info.amount] || 10), text: '', image: '', sound: '', duration: '', textDelay: '', textDuration: '' });
            scheduleSave(); renderInspector();
          },
        }, icon('plus'), `Ajouter une variante selon les ${info.amount}`),
        h('div.group-foot', {}, `Une alerte différente à partir d'un certain nombre de ${info.amount}. Le palier le plus haut atteint l'emporte.`),
      ] : [];
      return [
        bar,
        ...group(null, [
          field(k, 'enabled', { label: `Alertes « ${info.label} »`, type: 'toggle', onChange: () => renderInspector() }),
          field(k, 'text', { label: 'Texte', type: 'textarea', vars: varsOf(app.ui.alertKind) }),
          s.style.kicker && field(k, 'kicker', { label: 'Petit titre' }),
          !['follow', 'raid'].includes(app.ui.alertKind) && !isHype(app.ui.alertKind) && field(k, 'showMessage', { label: 'Afficher le message du viewer', type: 'toggle' }),
          field(k, 'textDelay', { label: 'Apparition du texte', sub: 'Après le début de l\'alerte', type: 'range', min: 0, max: 30, step: 0.5, unit: ' s' }),
          field(k, 'textDuration', { label: 'Durée du texte', sub: '0 = jusqu\'à la fin de l\'alerte', type: 'range', min: 0, max: 30, step: 0.5, unit: ' s' }),
          app.ui.alertKind === 'redeem' && field(k, 'onlyListed', { label: 'Seulement les récompenses listées', sub: 'Les autres ne déclenchent pas d\'alerte', type: 'toggle' }),
        ], isHype(app.ui.alertKind) ? '{user} est la personne qui a le plus contribué au train, {total} le nombre de points.' : null),
        ...group('Position du texte', [
          field(k, 'ownPos', { label: 'Position propre à cette alerte', sub: 'Si son image est différente des autres', type: 'toggle', onChange: v => {
            if (v && !k.textX && !k.textY && !k.textWidth) for (const p of ['textX', 'textY', 'textWidth']) k[p] = s.style[p];
            renderInspector();
          } }),
          ...(k.ownPos ? textPosCells(app.ui.alertKind) : []),
        ]),
        ...group('Médias', [
          field(k, 'image', { label: 'Image', sub: 'PNG, GIF, WebM…', type: 'media', accept: 'image' }),
          field(k, 'sound', { label: 'Son', type: 'media', accept: 'audio' }),
          field(k, 'volume', { label: 'Volume', type: 'range', min: 0, max: 100, unit: ' %' }),
          field(k, 'duration', { label: 'Durée de l\'alerte', sub: 'Image, son et texte', type: 'range', min: 1, max: 30, step: 0.5, unit: ' s' }),
        ], 'Dans OBS, coche « Contrôler l\'audio via OBS » sur la source pour régler le son dans le mixeur.'),
        ...variants,
      ];
    },
    'Avancé': () => cssGroup(s, 'Classes : .alert, .media, .title, .msg, .hl (valeurs).'),
  }),

  chat: s => ({
    'Apparence': () => [
      ...group('Texte', [
        field(s, 'font', { label: 'Police', type: 'font' }),
        field(s, 'size', { label: 'Taille', type: 'range', min: 10, max: 60, unit: ' px' }),
        field(s, 'color', { label: 'Couleur', type: 'color' }),
        field(s, 'nameWeight', { label: 'Graisse des pseudos', type: 'select', options: WEIGHTS }),
        field(s, 'showBadges', { label: 'Badges', type: 'toggle' }),
        field(s, 'shadow', { label: 'Ombre portée', type: 'toggle' }),
      ]),
      ...group('Fond des messages', [
        field(s, 'bubble', { label: 'Afficher un fond', type: 'toggle' }),
        field(s, 'bubbleColor', { label: 'Couleur', type: 'color' }),
        field(s, 'bubbleOpacity', { label: 'Opacité', type: 'range', min: 0, max: 100, unit: ' %' }),
        field(s, 'radius', { label: 'Arrondi', type: 'range', min: 0, max: 30, unit: ' px' }),
      ]),
      ...group('Animation', [
        field(s, 'anim', { label: 'Arrivée', type: 'select', options: { 'slide-left': 'Depuis la droite', 'slide-right': 'Depuis la gauche', 'slide-up': 'Depuis le bas', fade: 'Fondu', pop: 'Pop', none: 'Aucune' } }),
      ]),
    ],
    'Comportement': () => [
      ...group('Affichage', [
        field(s, 'maxMessages', { label: 'Messages à l\'écran', type: 'number', min: 1, max: 200 }),
        field(s, 'hideAfter', { label: 'Masquer après (s)', sub: '0 = jamais', type: 'number', min: 0, max: 600, step: 5 }),
      ]),
      ...group('Filtres', [
        field(s, 'hideCommands', { label: 'Masquer les commandes', sub: 'Messages qui commencent par !', type: 'toggle' }),
        field(s, 'hideShared', { label: 'Masquer le chat partagé', sub: 'Messages venant des autres chaînes', type: 'toggle' }),
        field(s, 'ignore', { label: 'Comptes ignorés', sub: 'Séparés par des virgules', stack: true }),
      ]),
    ],
    'Avancé': () => cssGroup(s, 'Classes : .line, .badge, .name, .text, .emote.'),
  }),

  goal: s => ({
    'Objectif': () => [
      ...group('Objectif', [
        field(s, 'title', { label: 'Titre', stack: true, placeholder: 'Objectif de follows' }),
        field(s, 'source', { label: 'Compte', type: 'select', options: { follows: 'Follows', subs: 'Subs (tous types)', bits: 'Bits', tips: 'Dons', raids: 'Raids', redeems: 'Points de chaîne', custom: 'Manuel / Streamer.bot' } }),
        field(s, 'target', { label: 'Cible', type: 'number', min: 1, max: 1e9 }),
        field(s, 'format', { label: 'Texte dans la barre', stack: true, type: 'textarea', vars: ['{current}', '{target}', '{percent}', '{remaining}'] }),
      ], 'La valeur actuelle se règle dans le panneau sous l\'aperçu.'),
    ],
    'Style': () => [
      ...group('Barre', [
        field(s, 'shape', { label: 'Forme', type: 'cards', art: layoutArt, options: { bar: 'Barre', ring: 'Anneau' } }),
        h('div.cell', {}, h('div.lbl', {}, 'Dégradés'), h('div.ctl', {}, h('div.swatches', {}, GOAL_BARS.map(b =>
          h('button', { title: b.name, style: `background:linear-gradient(135deg,${b.colors[0]},${b.colors[1]})`, onclick: () => { remember('bar'); s.barColor = b.colors[0]; s.barColor2 = b.colors[1]; scheduleSave(); renderInspector(); } }))))),
        field(s, 'barColor', { label: 'Couleur de départ', type: 'color' }),
        field(s, 'barColor2', { label: 'Couleur d\'arrivée', type: 'color' }),
        field(s, 'trackColor', { label: 'Couleur du fond', type: 'color' }),
        field(s, 'trackOpacity', { label: 'Opacité du fond', type: 'range', min: 0, max: 100, unit: ' %' }),
        field(s, 'height', { label: 'Hauteur', type: 'range', min: 6, max: 120, unit: ' px' }),
        field(s, 'barRadius', { label: 'Arrondi', type: 'range', min: 0, max: 99, unit: ' px' }),
      ]),
      ...textStyleGroups(s.style),
    ],
    'Avancé': () => cssGroup(s, 'Classes : .goal, .goal-title, .bar, .fill, .bar-label.'),
  }),

  eventlist: s => ({
    'Contenu': () => [
      ...group('Événements affichés', Object.entries(ALERT_KINDS).filter(([k]) => k in s.kinds).map(([k, inf]) => field(s.kinds, k, { label: inf.label, type: 'toggle' }))),
      ...group('Textes', Object.entries(ALERT_KINDS).filter(([k]) => k in s.texts).map(([k, inf]) => field(s.texts, k, { label: inf.label, stack: true }))),
      ...group('Liste', [
        field(s, 'max', { label: 'Nombre d\'éléments', type: 'number', min: 1, max: 30 }),
        field(s, 'direction', { label: 'Sens', type: 'segment', options: { column: 'Vertical', row: 'Horizontal' } }),
        field(s, 'showIcons', { label: 'Icônes', type: 'toggle' }),
        field(s, 'anim', { label: 'Arrivée', type: 'select', options: { 'slide-left': 'Depuis la droite', 'slide-right': 'Depuis la gauche', 'slide-down': 'Depuis le haut', fade: 'Fondu', pop: 'Pop', none: 'Aucune' } }),
      ]),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .elist, .tw (élément), .ico, .hl.'),
  }),

  label: s => ({
    'Contenu': () => [
      ...group('Affichage', [
        field(s, 'source', { label: 'Afficher', type: 'select', options: LABEL_SOURCES }),
        field(s, 'template', { label: 'Texte', type: 'textarea', vars: ['{user}', '{amount}', '{count}', '{months}', '{tier}', '{reward}', '{recipient}'] }),
        field(s, 'empty', { label: 'Texte si vide', stack: true }),
      ], 'Pour les totaux de session, utilise {count}. Réinitialise la session depuis la page Activité.'),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .tw, .hl.'),
  }),

  counter: s => ({
    'Contenu': () => [
      ...group('Compteur', [
        field(s, 'template', { label: 'Texte', type: 'textarea', vars: ['{count}'] }),
        field(s, 'step', { label: 'Pas des boutons + / −', type: 'number', min: 1, max: 1000 }),
      ], 'Pilote-le depuis le panneau sous l\'aperçu, ou depuis Streamer.bot (voir la page Streamer.bot).'),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .tw, .hl.'),
  }),

  credits: s => ({
    'Contenu': () => [
      ...group('Textes', [
        field(s, 'title', { label: 'Titre', stack: true }),
        field(s, 'footer', { label: 'Mot de la fin', stack: true }),
      ]),
      ...group('Sections', Object.keys(s.sections).map(k => {
        const c = field(s.sections, k, { label: '', type: 'toggle' });
        c.querySelector('.lbl').replaceChildren(h('input', { type: 'text', value: s.titles[k], style: 'width:100%', 'aria-label': tr('Titre'), oninput: e => { remember('sec' + k); s.titles[k] = e.target.value; scheduleSave(); } }));
        return c;
      }), 'Une section sans personne ne s\'affiche pas. Relais retient les participants depuis la dernière « Nouvelle session » (page Activité).'),
      ...group('Lignes en plus', [field(s, 'extra', { label: 'Une ligne par texte', type: 'textarea', placeholder: 'Musique : …' })]),
      ...group('Défilement', [
        field(s, 'speed', { label: 'Vitesse', type: 'range', min: 20, max: 300, step: 5, unit: ' px/s' }),
        field(s, 'loop', { label: 'Recommencer à la fin', type: 'toggle' }),
        field(s, 'ignore', { label: 'Comptes ignorés', sub: 'Séparés par des virgules', stack: true }),
      ], 'Le générique repart du début quand la source redevient visible dans OBS.'),
    ],
    'Style': () => textStyleGroups(s.style).slice(0, 2),
    'Avancé': () => cssGroup(s, 'Classes : .roll, h1, h2, h3, section, li.'),
  }),

  leaderboard: s => ({
    'Contenu': () => [
      ...group('Classement', [
        field(s, 'title', { label: 'Titre', stack: true }),
        field(s, 'metric', { label: 'Classer par', type: 'select', options: { messages: 'Messages', bits: 'Bits', gifts: 'Subs offerts', tips: 'Dons' } }),
        field(s, 'max', { label: 'Nombre de places', type: 'number', min: 1, max: 20 }),
        field(s, 'showBars', { label: 'Barres de comparaison', type: 'toggle' }),
        field(s, 'empty', { label: 'Texte si vide', stack: true }),
        field(s, 'ignore', { label: 'Comptes ignorés', sub: 'Séparés par des virgules', stack: true }),
      ], 'Repart de zéro avec « Nouvelle session » (page Activité).'),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .board, .rank, .who, .val, .meter.'),
  }),

  giveaway: s => ({
    'Contenu': () => [
      ...group('Giveaway', [
        field(s, 'title', { label: 'Titre', stack: true }),
        field(s, 'prize', { label: 'Lot', stack: true }),
        field(s, 'keyword', { label: 'Mot à écrire dans le chat' }),
        field(s, 'hideIdle', { label: 'Masquer quand il n\'y a rien', type: 'toggle' }),
      ], 'Ouvre les inscriptions et tire au sort depuis le panneau sous l\'aperçu.'),
      ...group('Textes', [
        field(s, 'howto', { label: 'Consigne', type: 'textarea', vars: ['{keyword}'] }),
        field(s, 'countText', { label: 'Participants', type: 'textarea', vars: ['{count}'] }),
        field(s, 'closedText', { label: 'Inscriptions fermées', stack: true }),
        field(s, 'winText', { label: 'Gagnant', type: 'textarea', vars: ['{user}'] }),
      ]),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .give, .prize, .reel, .name, .how, .count.'),
  }),

  poll: s => ({
    'Contenu': () => [
      ...group('Sondage', [
        field(s, 'question', { label: 'Question', stack: true }),
        field(s, 'options', { label: 'Choix (un par ligne)', type: 'textarea' }),
        field(s, 'seconds', { label: 'Durée (s)', sub: '0 = sans limite', type: 'number', min: 0, max: 3600, step: 10 }),
        field(s, 'hideIdle', { label: 'Masquer quand il n\'y a rien', type: 'toggle' }),
      ], 'Le chat vote avec le numéro (1, 2…), « !vote 2 » ou le texte du choix. Une voix par personne, modifiable.'),
      ...group('Textes', [
        field(s, 'howto', { label: 'Consigne', stack: true }),
        field(s, 'votesText', { label: 'Nombre de votes', type: 'textarea', vars: ['{count}'] }),
      ]),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .poll, h2, li, .best, .fillbar, .pct.'),
  }),

  wheel: s => ({
    'Contenu': () => [
      ...group('Cases', [field(s, 'options', { label: 'Une case par ligne', type: 'textarea' })], 'Pour qu\'une case tombe plus souvent, écris-la plusieurs fois.'),
      ...group('Lancement', [
        (() => {
          loadRewards();
          const c = field(s, 'reward', { label: 'Points de chaîne', sub: 'Récompense qui lance la roue', placeholder: 'Nom exact de la récompense', stack: true });
          c.querySelector('input').setAttribute('list', 'reward-list');
          c.append(h('datalist', { id: 'reward-list' }, app.rewards.map(r => h('option', { value: r }))));
          return c;
        })(),
        field(s, 'duration', { label: 'Durée de rotation', type: 'range', min: 2, max: 15, unit: ' s' }),
        field(s, 'hold', { label: 'Affichage du résultat', type: 'range', min: 1, max: 30, unit: ' s' }),
        field(s, 'resultText', { label: 'Résultat', type: 'textarea', vars: ['{result}', '{user}'] }),
        field(s, 'confetti', { label: 'Confettis', type: 'toggle' }),
        field(s, 'hideIdle', { label: 'Masquer entre deux tours', type: 'toggle' }),
      ]),
    ],
    'Style': () => [
      ...group('Couleurs des cases', [field(s, 'colors', { label: 'Codes séparés par des virgules', type: 'textarea', code: true })]),
      ...textStyleGroups(s.style).slice(0, 2),
    ],
    'Avancé': () => cssGroup(s, 'Classes : .disc, .slice, .pin, .hub, .result.'),
  }),

  boss: s => ({
    'Contenu': () => [
      ...group('Boss', [
        field(s, 'name', { label: 'Nom' }),
        field(s, 'image', { label: 'Image', sub: 'PNG, GIF, WebM…', type: 'media', accept: 'image', placeholder: 'Monstre de base' }),
        field(s, 'hp', { label: 'Points de vie', type: 'number', min: 1, max: 1e7, step: 100 }),
        field(s, 'growth', { label: 'En plus à chaque niveau', type: 'range', min: 0, max: 200, step: 5, unit: ' %' }),
      ], 'Un nouveau boss, plus solide, arrive à chaque victoire.'),
      ...group('Dégâts', [
        field(s, 'perFollow', { label: 'Par follow', type: 'number', min: 0, max: 1e6, step: 5 }),
        field(s, 'perSub', { label: 'Par sub', type: 'number', min: 0, max: 1e6, step: 10 }),
        field(s, 'perBit', { label: 'Par bit', type: 'number', min: 0, max: 1e4 }),
        field(s, 'perTip', { label: 'Par euro ou dollar donné', type: 'number', min: 0, max: 1e6, step: 10 }),
      ]),
      ...group('Textes', [
        field(s, 'levelText', { label: 'Niveau', type: 'textarea', vars: ['{level}'] }),
        field(s, 'winText', { label: 'Victoire', type: 'textarea', vars: ['{user}', '{boss}'] }),
      ]),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .arena, .mob, .plate, .hpbar, .hp, .dmg, .news.'),
  }),

  emotes: s => ({
    'Réglages': () => [
      ...group('Emotes', [
        field(s, 'mode', { label: 'Mouvement', type: 'select', options: { rain: 'Tombent du haut', float: 'Montent doucement', burst: 'Jaillissent du centre', jump: 'Sautent depuis le bas' } }),
        field(s, 'size', { label: 'Taille', type: 'range', min: 20, max: 200, unit: ' px' }),
        field(s, 'duration', { label: 'Durée', type: 'range', min: 1, max: 15, unit: ' s' }),
        field(s, 'perMessage', { label: 'Par message', type: 'range', min: 1, max: 30 }),
        field(s, 'max', { label: 'Maximum à l\'écran', type: 'range', min: 10, max: 300, step: 10 }),
        field(s, 'emoji', { label: 'Compter aussi les emojis', type: 'toggle' }),
      ]),
    ],
    'Avancé': () => cssGroup(s, 'Classes : .emotes, .emo.'),
  }),

  ticker: s => ({
    'Contenu': () => [
      ...group('Bandeau', [
        field(s, 'items', { label: 'Un message par ligne', type: 'textarea', vars: ['{follow}', '{sub}', '{raid}', '{cheer}', '{tip}', '{top}', '{follows}', '{subs}', '{bits}'] }),
        field(s, 'separator', { label: 'Séparateur' }),
        field(s, 'speed', { label: 'Vitesse', type: 'range', min: 20, max: 400, step: 10, unit: ' px/s' }),
      ], 'Au singulier, le dernier pseudo ; au pluriel, le total de la session. Une ligne attend d\'avoir une valeur pour s\'afficher.'),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .ticker, .it, .sep, .hl.'),
  }),

  clock: s => ({
    'Contenu': () => [
      ...group('Horloge', [
        field(s, 'mode', { label: 'Afficher', type: 'select', options: { time: 'L\'heure', date: 'La date', uptime: 'La durée du live' }, onChange: () => renderInspector() }),
        field(s, 'template', { label: 'Texte', type: 'textarea', vars: ['{time}', '{date}'] }),
        s.mode !== 'date' && field(s, 'seconds', { label: 'Afficher les secondes', type: 'toggle' }),
        s.mode === 'time' && field(s, 'hour12', { label: 'Format 12 heures', type: 'toggle' }),
        s.mode === 'uptime' && field(s, 'offline', { label: 'Texte hors live', stack: true }),
      ], s.mode === 'uptime' ? 'La durée part du début du live annoncé par Streamer.bot, ou de « Nouvelle session ».' : null),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .tw.'),
  }),

  socials: s => ({
    'Contenu': () => [
      h('div.group-title', {}, 'Tes liens'),
      h('div.group', {}, s.items.map((it, i) => h('div.cell', {},
        h('select', { style: 'width:120px', onchange: e => { remember('soc'); it.brand = e.target.value; scheduleSave(); } }, Object.entries(BRANDS).map(([k, b]) => h('option', { value: k, selected: k === it.brand }, b.label))),
        h('input', { type: 'text', value: it.text, style: 'flex:1', oninput: e => { remember('soct' + i); it.text = e.target.value; scheduleSave(); } }),
        h('button.btn.plain.icon.sm', { title: 'Supprimer', onclick: () => { remember('socdel'); s.items.splice(i, 1); scheduleSave(); renderInspector(); } }, icon('trash'))))),
      h('button.btn', { style: 'width:100%;margin-top:10px', onclick: () => { remember('socadd'); s.items.push({ brand: 'youtube', text: '' }); scheduleSave(); renderInspector(); } }, icon('plus'), 'Ajouter un lien'),
      ...group('Affichage', [
        field(s, 'mode', { label: 'Disposition', type: 'segment', options: { rotate: 'Un par un', list: 'En liste' } }),
        field(s, 'every', { label: 'Changer toutes les', type: 'range', min: 2, max: 60, unit: ' s' }),
        field(s, 'brandColors', { label: 'Couleurs des réseaux', type: 'toggle' }),
      ]),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .soc, .logo.'),
  }),

  welcome: s => ({
    'Contenu': () => [
      ...group('Bienvenue', [
        field(s, 'text', { label: 'Texte', type: 'textarea', vars: ['{user}'] }),
        field(s, 'duration', { label: 'Durée', type: 'range', min: 1, max: 30, unit: ' s' }),
        field(s, 'max', { label: 'Messages à l\'écran', type: 'number', min: 1, max: 10 }),
        field(s, 'anim', { label: 'Arrivée', type: 'select', options: { 'slide-left': 'Depuis la droite', 'slide-right': 'Depuis la gauche', 'slide-up': 'Depuis le bas', fade: 'Fondu', pop: 'Pop', none: 'Aucune' } }),
        field(s, 'sound', { label: 'Son', type: 'media', accept: 'audio' }),
        field(s, 'volume', { label: 'Volume', type: 'range', min: 0, max: 100, unit: ' %' }),
        field(s, 'ignore', { label: 'Comptes ignorés', sub: 'Séparés par des virgules', stack: true }),
      ], 'Chaque personne est saluée une fois par session (page Activité).'),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .tw, .hl.'),
  }),

  ambience: s => ({
    'Réglages': () => [
      ...group('Ambiance', [
        field(s, 'type', { label: 'Effet', type: 'select', options: { snow: 'Neige', petals: 'Pétales', fireflies: 'Lucioles', hearts: 'Cœurs', stars: 'Étoiles', bubbles: 'Bulles de savon', confetti: 'Confettis', rain: 'Pluie' } }),
        field(s, 'density', { label: 'Quantité', type: 'range', min: 5, max: 400, step: 5 }),
        field(s, 'speed', { label: 'Vitesse', type: 'range', min: .2, max: 3, step: .1, unit: ' ×' }),
        field(s, 'size', { label: 'Taille', type: 'range', min: .3, max: 4, step: .1, unit: ' ×' }),
        field(s, 'opacity', { label: 'Opacité', type: 'range', min: 5, max: 100, unit: ' %' }),
        field(s, 'bursts', { label: 'Réagir aux événements', sub: 'Une gerbe à chaque follow, sub, raid…', type: 'toggle' }),
      ]),
      ...group('Couleurs', [
        field(s, 'ownColors', { label: 'Choisir les couleurs', type: 'toggle', onChange: () => renderInspector() }),
        ...(s.ownColors ? ['color1', 'color2', 'color3'].map((k, i) => field(s, k, { label: `Couleur ${i + 1}`, type: 'color' })) : []),
      ]),
    ],
    'Avancé': () => cssGroup(s, 'Classes : .fx.'),
  }),

  scene: s => ({
    'Contenu': () => [
      ...group('Textes', [
        field(s, 'title', { label: 'Titre', stack: true }),
        field(s, 'subtitle', { label: 'Sous-titre', stack: true }),
      ]),
      ...group('Compte à rebours', [
        field(s, 'countdown', { label: 'Afficher', type: 'toggle' }),
        field(s, 'minutes', { label: 'Durée (min)', type: 'number', min: 0, max: 180 }),
        field(s, 'endText', { label: 'Texte à la fin', stack: true }),
      ], 'Il repart quand la source redevient visible dans OBS, ou avec le bouton sous l\'aperçu.'),
      ...group('Fond', [
        field(s, 'background', { label: 'Fond', type: 'cards', art: sceneArt(s), options: { aurora: 'Aurore', gradient: 'Dégradé', dots: 'Pois', stripes: 'Rayures', grid: 'Grille', image: 'Image', none: 'Transparent' }, onChange: () => renderInspector() }),
        s.background === 'image' && field(s, 'image', { label: 'Image', type: 'media', accept: 'image' }),
        field(s, 'color1', { label: 'Couleur du fond', type: 'color' }),
        field(s, 'color2', { label: 'Couleur 2', type: 'color' }),
        field(s, 'color3', { label: 'Couleur 3', type: 'color' }),
        field(s, 'particles', { label: 'Particules', type: 'select', options: { none: 'Aucune', stars: 'Étoiles', snow: 'Neige', petals: 'Pétales', fireflies: 'Lucioles', hearts: 'Cœurs', bubbles: 'Bulles de savon', confetti: 'Confettis' } }),
      ]),
    ],
    'Style': () => textStyleGroups(s.style).slice(0, 2),
    'Avancé': () => cssGroup(s, 'Classes : .scene, .bgd, h1, p, .cd.'),
  }),

  frame: s => ({
    'Cadre': () => [
      ...group('Contour', [
        field(s, 'look', { label: 'Forme', type: 'cards', art: frameArt(s), options: { gradient: 'Dégradé animé', runner: 'Lumière qui tourne', glow: 'Néon', solid: 'Uni', double: 'Double', corners: 'Coins' } }),
        field(s.style, 'accent', { label: 'Couleur 1', type: 'color' }),
        field(s.style, 'accent2', { label: 'Couleur 2', type: 'color' }),
        field(s, 'thickness', { label: 'Épaisseur', type: 'range', min: 1, max: 40, unit: ' px' }),
        field(s, 'radius', { label: 'Arrondi', type: 'range', min: 0, max: 400, unit: ' px' }),
        field(s, 'inset', { label: 'Marge', type: 'range', min: 0, max: 80, unit: ' px' }),
        field(s, 'speed', { label: 'Durée d\'un tour', sub: '0 = immobile', type: 'range', min: 0, max: 30, unit: ' s' }),
        field(s, 'react', { label: 'Réagir aux événements', sub: 'Un éclat à chaque follow, sub, raid…', type: 'toggle' }),
      ], 'Donne à la source la taille de ta caméra et place-la juste au-dessus.'),
      ...group('Étiquette', [
        field(s, 'label', { label: 'Texte', sub: 'Vide = pas d\'étiquette', stack: true }),
        field(s, 'labelPos', { label: 'Position', type: 'select', options: { 'bottom-left': 'En bas à gauche', 'bottom-center': 'En bas au centre', 'bottom-right': 'En bas à droite', 'top-left': 'En haut à gauche', 'top-center': 'En haut au centre', 'top-right': 'En haut à droite' } }),
      ]),
    ],
    'Étiquette': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .edge, .tag.'),
  }),

  timer: s => ({
    'Contenu': () => [
      ...group('Minuteur', [
        field(s, 'minutes', { label: 'Durée de départ (min)', type: 'number', min: 0, max: 100000 }),
        field(s, 'template', { label: 'Texte', type: 'textarea', vars: ['{time}'] }),
        field(s, 'endText', { label: 'Texte à la fin', stack: true }),
      ]),
      ...group('Subathon', [
        field(s, 'subathon', { label: 'Ajouter du temps automatiquement', type: 'toggle' }),
        field(s, 'perSub', { label: 'Par sub (s)', type: 'number', min: 0, max: 3600, step: 10 }),
        field(s, 'perBits', { label: 'Par 100 bits (s)', type: 'number', min: 0, max: 3600, step: 5 }),
        field(s, 'perFollow', { label: 'Par follow (s)', type: 'number', min: 0, max: 3600, step: 5 }),
        field(s, 'perRaid', { label: 'Par raid (s)', type: 'number', min: 0, max: 3600, step: 10 }),
        field(s, 'perTip', { label: 'Par euro ou dollar donné (s)', type: 'number', min: 0, max: 3600, step: 5 }),
      ], 'Le temps n\'est ajouté que lorsque le minuteur tourne.'),
    ],
    'Style': () => textStyleGroups(s.style),
    'Avancé': () => cssGroup(s, 'Classes : .tw, .hl.'),
  }),
};

// =================================================================== tests & contrôles (sous l'aperçu)

const NAMES = ['Lina', 'Nari', 'PixelFox', 'Kiwi_42', 'Moonlight', 'Tartiflette', 'NeoCat', 'Brioche'];
const MSGS = ['Trop bien ce stream !', 'GG pour la partie', 'Coucou tout le monde', 'Je passe dire bonjour', 'Le dessin est magnifique'];

function alertTest(kind, amount) {
  const user = pick(NAMES);
  const ev = { kind, platform: 'twitch', user, message: tr(pick(MSGS)) };
  if (kind === 'sub') ev.tier = pick(['1', '2', '3', 'Prime']);
  if (kind === 'resub') { ev.months = amount || pick([3, 7, 12, 24]); ev.amount = ev.months; ev.tier = '1'; }
  if (kind === 'giftsub') ev.recipient = pick(NAMES.filter(n => n !== user));
  if (kind === 'giftbomb') ev.amount = amount || pick([5, 10, 20]);
  if (kind === 'cheer') ev.amount = amount || pick([100, 500, 1000]);
  if (kind === 'raid') ev.amount = amount || pick([12, 45, 130]);
  if (kind === 'redeem') {
    const named = (app.current?.settings?.kinds?.redeem?.variants || []).map(v => v.reward).filter(Boolean);
    ev.reward = pick(named.length ? named : ['Hydrate-toi', 'Choisis la musique', 'Dessine-moi un mouton'].map(tr));
    ev.message = tr('Avec plaisir !');
  }
  if (kind === 'tip') { ev.amount = amount || pick([2, 5, 10, 25]); ev.currency = 'EUR'; }
  if (isHype(kind)) {
    ev.level = ev.amount = amount || (kind === 'hypestart' ? 1 : pick([2, 3, 4, 5]));
    ev.total = ev.level * 1600;
    if (kind !== 'hypeend') ev.percent = pick([5, 20, 45]);
  }
  if (kind === 'follow' || kind === 'raid' || isHype(kind)) delete ev.message;
  return ev;
}

function chatTest(type) {
  const user = pick(NAMES);
  const ev = { kind: 'chat', platform: 'twitch', user, login: user.toLowerCase(), msgId: Math.random().toString(36).slice(2) };
  if (type === 'emote') {
    ev.text = tr('Salut Kappa ça va ?');
    ev.parts = [{ t: 'text', v: tr('Salut ') }, { t: 'emote', url: 'https://static-cdn.jtvnw.net/emoticons/v2/25/default/dark/2.0', alt: 'Kappa' }, { t: 'text', v: tr(' ça va ?') }];
  } else if (type === 'long') {
    ev.text = tr('Petit message un peu plus long pour voir comment le chat gère les retours à la ligne quand quelqu\'un raconte sa vie 😄');
  } else if (type === 'action') {
    ev.text = tr('danse sur la musique');
    ev.action = true;
  } else ev.text = tr(pick(MSGS));
  return ev;
}

const sendTest = ev => { if (app.current?.kind === 'alerts' && ev.kind !== 'alert_skip') playAlert(); return api('/api/test', 'POST', ev).catch(() => hud('Test impossible', false)); };
const control = ev => api('/api/control', 'POST', ev).catch(() => hud('Action impossible', false));
const resetPreview = () => api('/api/state/preview-reset', 'POST').then(() => hud('Aperçu réinitialisé'));

function dockContent(w) {
  const btn = (label, run, ic) => h('button.btn.sm', { onclick: run }, ic && icon(ic), label);
  const L = t => h('span.lbl', {}, t);
  const evGlyph = k => { const g = svg(glyph(k)); g.setAttribute('class', 'ev'); g.setAttribute('width', 13); return g; };
  const SEP = () => h('span.sepv');
  const alertButtons = () => Object.entries(ALERT_KINDS).map(([k, inf]) => h('button.btn.sm', { style: `--c:${EV_COLOR[k]}`, onclick: () => sendTest(alertTest(k)) }, evGlyph(k), inf.label));
  switch (w.kind) {
    case 'alerts':
      return [L('Tester'), ...alertButtons(), btn('5000 bits', () => sendTest(alertTest('cheer', 5000))), h('span.grow'), btn('Passer', () => sendTest({ kind: 'alert_skip' }), 'play')];
    case 'chat':
      return [L('Tester'), btn('Message', () => sendTest(chatTest())), btn('Avec emote', () => sendTest(chatTest('emote'))), btn('Long', () => sendTest(chatTest('long'))), btn('/me', () => sendTest(chatTest('action'))),
        btn('Rafale', () => { for (let i = 0; i < 8; i++) setTimeout(() => sendTest(chatTest(pick(['', 'emote', 'long']))), i * 220); }), h('span.grow'), btn('Vider', () => sendTest({ kind: 'chat_clear' }), 'trash')];
    case 'eventlist':
    case 'label':
      return [L('Tester'), btn('Follow', () => sendTest(alertTest('follow'))), btn('Sub', () => sendTest(alertTest('sub'))), btn('Bits', () => sendTest(alertTest('cheer'))), btn('Raid', () => sendTest(alertTest('raid'))),
        h('span.grow'), btn('Réinitialiser l\'aperçu', resetPreview, 'reset')];
    case 'goal': {
      const val = h('input', { type: 'number', min: 0, style: 'width:80px' });
      api('/api/state').then(st => { val.value = st.goals?.[w.id] || 0; });
      const src = w.settings.source;
      const testKind = { follows: 'follow', subs: 'sub', bits: 'cheer', tips: 'tip', raids: 'raid', redeems: 'redeem' }[src];
      return [L('Valeur'), h('div.stepper', {}, h('button', { onclick: () => control({ kind: 'goal', widget: w.id, delta: -1 }) }, '−'), val, h('button', { onclick: () => control({ kind: 'goal', widget: w.id, delta: 1 }) }, '+')),
        btn('Appliquer', () => control({ kind: 'goal', widget: w.id, value: Number(val.value) || 0 }), 'check'),
        btn('Remettre à 0', () => { val.value = 0; control({ kind: 'goal', widget: w.id, value: 0 }); }, 'reset'),
        testKind && SEP(), testKind && L('Tester'), testKind && btn('Événement', () => sendTest(alertTest(testKind))),
        h('span.grow'), btn('Réinitialiser l\'aperçu', resetPreview)];
    }
    case 'counter': {
      const step = () => Number(w.settings.step) || 1;
      return [L('Compteur'), btn('−', () => control({ kind: 'counter', widget: w.id, delta: -step() })), btn('+', () => control({ kind: 'counter', widget: w.id, delta: step() }), 'plus'),
        btn('Remettre à 0', () => control({ kind: 'counter', widget: w.id, value: 0 }), 'reset')];
    }
    case 'credits':
      return [L('Générique'), btn('Relancer', () => control({ kind: 'credits' }), 'play'), SEP(), L('Remplir l\'aperçu'), btn('Ajouter des participants', () => {
        for (const n of NAMES) sendTest({ ...chatTest(), user: n, login: n.toLowerCase() });
        for (const k of ['follow', 'follow', 'sub', 'giftbomb', 'cheer', 'raid']) sendTest(alertTest(k));
        setTimeout(() => sendTest({ kind: 'credits' }), 600);
      })];
    case 'leaderboard':
      return [L('Tester'), btn('Messages', () => { for (let i = 0; i < 10; i++) sendTest(chatTest()); }), btn('Bits', () => sendTest(alertTest('cheer'))), btn('Subs offerts', () => sendTest(alertTest('giftbomb')))];
    case 'giveaway': {
      const act = action => () => control({ kind: 'giveaway', widget: w.id, action });
      return [L('Giveaway'), btn('Ouvrir', act('open'), 'play'), btn('Fermer les inscriptions', act('close')), btn('Tirer au sort', act('draw'), 'gift'), btn('Réinitialiser', act('reset'), 'reset'),
        SEP(), L('Aperçu'), btn('Faux participants', () => { sendTest({ kind: 'giveaway', widget: w.id, action: 'open' }).then(() => NAMES.forEach((n, i) => setTimeout(() => sendTest({ ...chatTest(), user: n, login: n.toLowerCase(), text: w.settings.keyword }), i * 150))); }),
        btn('Faux tirage', () => sendTest({ kind: 'giveaway', widget: w.id, action: 'draw' }))];
    }
    case 'poll': {
      const act = action => () => control({ kind: 'poll', widget: w.id, action });
      return [L('Sondage'), btn('Lancer', act('start'), 'play'), btn('Arrêter', act('stop'), 'pause'), btn('Réinitialiser', act('reset'), 'reset'), SEP(), L('Aperçu'),
        btn('Faux votes', () => { sendTest({ kind: 'poll', widget: w.id, action: 'start' }).then(() => NAMES.forEach((n, i) => setTimeout(() => sendTest({ ...chatTest(), user: n, login: n.toLowerCase(), text: String(1 + Math.floor(Math.random() * Math.max(1, w.settings.options.split('\n').filter(x => x.trim()).length))) }), i * 200))); })];
    }
    case 'wheel':
      return [L('Roue'), btn('Lancer', () => control({ kind: 'wheel', widget: w.id }), 'play')];
    case 'boss':
      return [L('Boss'), btn('Taper (50)', () => control({ kind: 'boss', widget: w.id, damage: 50 })), btn('Nouveau combat', () => control({ kind: 'boss', widget: w.id, action: 'reset' }), 'reset'),
        SEP(), L('Tester'), btn('Follow', () => sendTest(alertTest('follow'))), btn('Sub', () => sendTest(alertTest('sub'))), btn('Bits', () => sendTest(alertTest('cheer')))];
    case 'emotes':
      return [L('Tester'), btn('Avec emote', () => sendTest(chatTest('emote'))), btn('Emojis', () => sendTest({ ...chatTest(), text: '💜 🔥 😂 ✨' })), btn('Rafale', () => { for (let i = 0; i < 6; i++) setTimeout(() => sendTest(chatTest('emote')), i * 250); })];
    case 'welcome':
      return [L('Tester'), btn('Nouvelle personne', () => sendTest({ ...chatTest(), welcomeTest: true }))];
    case 'ticker':
      return [L('Tester'), btn('Follow', () => sendTest(alertTest('follow'))), btn('Sub', () => sendTest(alertTest('sub'))), btn('Bits', () => sendTest(alertTest('cheer')))];
    case 'ambience':
    case 'frame':
      return [L('Tester'), btn('Follow', () => sendTest(alertTest('follow'))), btn('Sub', () => sendTest(alertTest('sub')))];
    case 'scene':
      return [L('Compte à rebours'), btn('Relancer', () => control({ kind: 'scene' }), 'reset')];
    case 'socials':
      return [h('span', { style: 'color:var(--text2)' }, 'Rien à tester : modifie tes liens à droite.')];
    case 'clock':
      return [L('Durée du live'), btn('Simuler le début du live', () => sendTest({ kind: 'stream_online' }), 'play'), btn('Fin du live', () => sendTest({ kind: 'stream_offline' }))];
    case 'custom':
      return [L('Tester'), ...['follow', 'sub', 'resub', 'giftsub', 'giftbomb', 'cheer', 'tip', 'raid'].map(k => btn(ALERT_KINDS[k].label, () => sendTest(alertTest(k)))),
        btn('Message', () => sendTest(chatTest('emote'))), btn('Rafale', () => { for (let i = 0; i < 6; i++) setTimeout(() => sendTest(chatTest(pick(['', 'emote', 'long']))), i * 250); }),
        h('span.grow'), btn('Réinitialiser l\'aperçu', resetPreview, 'reset')];
    case 'timer':
      return [L('Minuteur'), btn('Démarrer / Pause', () => control({ kind: 'timer', widget: w.id, action: 'toggle' }), 'play'),
        btn('Réinitialiser', () => control({ kind: 'timer', widget: w.id, action: 'reset' }), 'reset'), SEP(),
        btn('+1 min', () => control({ kind: 'timer', widget: w.id, action: 'add', seconds: 60 })), btn('−1 min', () => control({ kind: 'timer', widget: w.id, action: 'add', seconds: -60 })),
        w.settings.subathon && SEP(), w.settings.subathon && L('Tester'), w.settings.subathon && btn('Sub', () => sendTest(alertTest('sub')))];
  }
  return [];
}

// =================================================================== éditeur de widget

const SIZES = { '1920x1080': '1920 × 1080', '1280x720': '1280 × 720', '1920x60': '1920 × 60', '700x700': '700 × 700', '640x480': '640 × 480', '640x400': '640 × 400', '600x240': '600 × 240', '500x500': '500 × 500', '500x400': '500 × 400', '500x120': '500 × 120', '800x600': '800 × 600', '800x120': '800 × 120', '600x80': '600 × 80', '500x140': '500 × 140', '500x100': '500 × 100', '450x800': '450 × 800', '400x400': '400 × 400', '400x1080': '400 × 1080' };
const BGS = { 'bg-scene': 'Paysage', 'bg-check': 'Damier', 'bg-dark': 'Noir', 'bg-light': 'Blanc', 'bg-green': 'Vert' };

/** Sections repliées au départ : l'essentiel d'abord, le reste à un clic. */
const FOLDED = new Set(['Position du texte', 'Fond', 'Message du viewer', 'Fond des messages', 'Couleurs des cases', 'Filtres', 'Lignes en plus', 'Subathon', 'Sections', 'Dégâts', 'Couleurs', 'Variantes']);

const secKey = title => `${app.current.kind}/${app.ui.tab}/${title}`;

/** Range les réglages d'un onglet dans des sections à ouvrir. */
function sections(nodes) {
  const out = [];
  let body = null;
  const count = nodes.filter(n => n.classList?.contains('group-title')).length;
  for (const n of nodes) {
    if (!n.classList?.contains('group-title')) { (body || out)[body ? 'append' : 'push'](n); continue; }
    const title = n.dataset.k || n.textContent, key = secKey(title);
    const open = count === 1 || (app.sections[key] ?? !FOLDED.has(title));
    body = h('div.sec-body', { hidden: !open });
    const own = body;
    const sec = h(`section.sec${open ? '.open' : ''}`, { 'data-k': title },
      h('button.sec-head', { 'aria-expanded': String(open), onclick: e => {
        const on = own.hidden;
        app.sections[key] = on;
        own.hidden = !on;
        sec.classList.toggle('open', on);
        e.currentTarget.setAttribute('aria-expanded', String(on));
      } }, title, svg(icon('chev', 'i chev'))), body);
    out.push(sec);
  }
  return out;
}

/** Styles en un clic, chacun dessiné avec sa police et sa matière. */
function looksRow(w) {
  const css = s => `--accent:${s.accent};--accent2:${s.accent2};--pad:12px;font-family:'${s.font}';font-weight:${s.weight};color:${s.color};border-radius:${Math.min(18, s.radius)}px;${s.bare ? '' : `background-color:${s.bg};`}${s.box || ''}${s.text || ''}`;
  const row = h('div.looks', { role: 'group', 'aria-label': tr('Styles') },
    themesFor(w.kind).map(t => h('button.look', { title: t.desc, onclick: () => useTheme(w, t) },
      h('span.pic', {}, h('span', { style: css(STYLES[t.id]) }, 'Aa')), t.name)),
    h('button.look.all', { onclick: () => themesSheet(w) }, h('span.pic', {}, icon('sparkle')), 'Tout voir'));
  row.addEventListener('wheel', e => { if (!e.deltaX && !e.shiftKey) { e.preventDefault(); row.scrollLeft += e.deltaY; } }, { passive: false });
  row.addEventListener('scroll', () => { app.ui.looks = row.scrollLeft; });
  requestAnimationFrame(() => { row.scrollLeft = app.ui.looks || 0; });
  return row;
}

function useTheme(w, t) {
  remember('theme');
  applyTheme(w.kind, w.settings, t.id);
  scheduleSave();
  renderInspector();
  hud(`Style « ${tr(t.name)} » appliqué`);
}

/** Un chat vide ne montre rien à régler : quelques faux messages, dans l'aperçu seulement. */
function fillChat(w, iframe) {
  if (w.kind !== 'chat') return;
  setTimeout(() => {
    if (app.current !== w || iframe.contentDocument?.querySelector('.line')) return;
    ['', 'emote', 'long', ''].forEach((type, i) => setTimeout(() => app.current === w && sendTest(chatTest(type)), i * 160));
  }, 700);
}

const LOOK_TABS = ['Apparence', 'Style', 'Cadre'];

function renderInspector() {
  const w = app.current;
  const tabs = FORMS[w.kind](w.settings);
  if (!tabs[app.ui.tab]) app.ui.tab = Object.keys(tabs)[0];
  const insp = $('#inspector');
  const scroll = insp.scrollTop;
  $('#tabs').replaceChildren(...Object.keys(tabs).map(t => h(`button${t === app.ui.tab ? '.on' : ''}`, { role: 'tab', 'aria-selected': String(t === app.ui.tab), onclick: () => { app.ui.tab = t; renderInspector(); insp.scrollTop = 0; } }, t)));
  const nodes = tabs[app.ui.tab]().flat().filter(Boolean);
  insp.replaceChildren(
    ...(LOOK_TABS.includes(app.ui.tab) && themesFor(w.kind).length ? [looksRow(w)] : []),
    ...(w.kind === 'custom' ? nodes : sections(nodes)));
  insp.scrollTop = scroll;
  holdAlert();
  updateUndoButtons();
}

// ----- cliquer un élément de la scène ouvre ses réglages

/** Du plus précis au plus large : élément du widget, onglet, section. */
const ZONES = {
  alerts: [['.msg', 'Apparence', 'Message du viewer'], ['.text', 'Apparence', 'Titre'], ['.media', 'Événements', 'Médias'], ['.alert', 'Apparence', 'Fond']],
  chat: [['.name, .text', 'Apparence', 'Texte'], ['.line', 'Apparence', 'Fond des messages']],
  goal: [['.goal-title', 'Objectif', 'Objectif'], ['.bar, .ring, svg', 'Style', 'Barre']],
  scene: [['h1, p', 'Contenu', 'Textes'], ['.cd', 'Contenu', 'Compte à rebours'], ['.scene', 'Contenu', 'Fond']],
  frame: [['.tag', 'Étiquette', 'Texte'], ['.edge', 'Cadre', 'Contour']],
  wheel: [['.result', 'Style', 'Texte'], ['.disc', 'Contenu', 'Cases']],
  boss: [['.plate, .news', 'Style', 'Texte'], ['.arena', 'Contenu', 'Boss']],
  emotes: [], ambience: [], custom: [],
};
const ANY = [['.tw, .panel, .roll, .ticker, .board, .poll, .give, .elist', 'Style', 'Texte']];

function zoneAt(doc, kind, x, y) {
  for (const [sel, tab, title] of ZONES[kind] || ANY) {
    for (const el of doc.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return { r, tab, title };
    }
  }
  return null;
}

function openSection(tab, title) {
  app.ui.tab = tab;
  app.sections[secKey(title)] = true;
  renderInspector();
  const sec = [...document.querySelectorAll('.sec')].find(s => s.dataset.k === title);
  if (!sec) return;
  sec.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  sec.classList.add('flash');
}

/** Survol et clic dans l'aperçu (même origine que l'éditeur ; un widget personnalisé ne l'est pas). */
function wirePreview(w, iframe, frame, hint) {
  const doc = iframe.contentDocument, win = iframe.contentWindow;
  if (!doc || !(ZONES[w.kind] || ANY).length) return;
  const box = $('.zone', frame) || h('div.zone');
  frame.append(box);
  let down = null;
  const hide = () => box.classList.remove('on');
  win.addEventListener('pointermove', e => {
    const z = !down && zoneAt(doc, w.kind, e.clientX, e.clientY);
    if (!z) return hide();
    Object.assign(box.style, { left: z.r.left + 'px', top: z.r.top + 'px', width: z.r.width + 'px', height: z.r.height + 'px' });
    box.classList.add('on');
  });
  doc.addEventListener('pointerleave', hide);
  win.addEventListener('pointerdown', e => { down = [e.screenX, e.screenY]; hide(); });
  win.addEventListener('pointerup', e => {
    const still = down && Math.hypot(e.screenX - down[0], e.screenY - down[1]) < 4;
    down = null;
    hint.textContent = '';
    app.hinted = true;
    const z = still && zoneAt(doc, w.kind, e.clientX, e.clientY);
    if (z) openSection(z.tab, z.title);
  });
  win.addEventListener('keydown', e => { if (e.ctrlKey && 'zy'.includes(e.key.toLowerCase())) { e.preventDefault(); undo(e.key.toLowerCase() === 'y' || e.shiftKey); } });
}

function themesSheet(w) {
  sheet({
    title: 'Styles',
    desc: 'Change l\'apparence en un clic. Tes textes, tes médias et tes réglages restent. Ctrl+Z pour revenir en arrière.',
    width: 900,
    body: h('div.theme-grid', {}, themesFor(w.kind).map(t => {
      const s = applyTheme(w.kind, structuredClone(w.settings), t.id);
      return h('button.theme-card', {
        onclick: () => { closeSheet(); useTheme(w, t); },
      }, demoStage(w.kind, s), h('b', {}, t.name), h('small', {}, t.desc));
    })),
  });
}

function showEditor(w) {
  if (app.current?.id !== w.id) app.ui.tab = null;
  clearInterval(app.playing);
  app.playing = null;
  app.placing = null;
  app.current = w;
  w.settings = withDefaults(w.kind, w.settings);
  const info = KINDS[w.kind];
  // Les widgets personnalisés sont servis sur une autre origine (localhost) : leur code
  // n'a pas accès aux réglages de Relais.
  const custom = w.kind === 'custom';
  const url = `http://${custom ? 'localhost' : '127.0.0.1'}:${app.port}/w/${w.id}`;
  setGlow(colorOf(w));
  let size = app.sizeFor[w.id] || info.preview;

  const iframe = h('iframe', { src: custom ? `${url}?preview=1` : `/w/${w.id}?preview=1`, title: 'Aperçu' });
  // Aperçu rechargé pendant le placement : le widget doit être prêt à l'écouter.
  const hint = h('div.stage-hint', {}, app.hinted || !(ZONES[w.kind] || ANY).length ? '' : w.kind === 'alerts' ? 'Glisse le texte pour le placer, clique un élément pour le régler' : 'Clique un élément pour le régler');
  const frame = h('div.frame', {}, iframe);
  iframe.addEventListener('load', () => { if (!custom) wirePreview(w, iframe, frame, hint); holdAlert(true); fillChat(w, iframe); });
  const sizeInfo = h('span.stage-info');
  const stage = h(`div.stage.${app.bg}`, {}, frame, hint);
  const fit = () => {
    const [fw, fh] = size.split('x').map(Number);
    // clientWidth ignore l'animation d'ouverture des fiches.
    const r = { width: stage.clientWidth, height: stage.clientHeight };
    if (!r.width) return;
    const scale = Math.min((r.width - 28) / fw, (r.height - 104) / fh, 1);
    Object.assign(frame.style, { width: fw + 'px', height: fh + 'px', transform: `scale(${scale})` });
    frame.style.setProperty('--k', scale);
    sizeInfo.textContent = `${Math.round(scale * 100)} %`;
  };
  new ResizeObserver(fit).observe(stage);

  const swatches = h('div.swatches', {}, Object.entries(BGS).map(([cls, label]) =>
    h(`button.${cls}${cls === app.bg ? '.on' : ''}`, {
      title: label, onclick: e => {
        stage.classList.replace(app.bg, cls);
        app.bg = cls;
        swatches.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget));
      },
    })));

  const title = h('input.title-input', {
    type: 'text', value: w.name, spellcheck: false,
    oninput: e => { w.name = e.target.value; scheduleSave(); },
    onchange: () => renderSidebar(),
  });

  const more = h('button.btn.icon', {
    title: 'Plus', onclick: e => menu(e.currentTarget, [
      { label: 'Dupliquer', icon: 'dup', run: () => duplicateWidget(w) },
      { label: 'Exporter…', icon: 'download', run: () => exportWidget(w) },
      '-',
      { label: 'Supprimer', icon: 'trash', danger: true, run: () => deleteWidget(w) },
    ]),
  }, icon('dots'));

  stage.append(h('div.stage-bar', {},
    h('select', { 'aria-label': tr('Taille de l\'aperçu'), title: `Taille conseillée : ${info.size}`, onchange: e => { size = e.target.value; app.sizeFor[w.id] = size; fit(); } },
      !SIZES[size] && h('option', { value: size, selected: true }, size.replace('x', ' × ')),
      Object.entries(SIZES).map(([v, l]) => h('option', { value: v, selected: v === size }, l))),
    sizeInfo,
    h('span.grow'),
    swatches,
    h('button.btn.plain.icon', { title: 'Recharger l\'aperçu', onclick: () => { iframe.src = iframe.src; } }, icon('refresh'))));

  setMain(
    h('div.toolbar', {},
      h('span.tile.lg', { style: `--c:${info.color}` }, icon(info.icon)),
      h('div.title-block', {}, title, h('div.subtitle', {}, info.label, ' · ', h('code', {}, url))),
      h('button.btn.plain.icon', { id: 'undo-btn', title: 'Annuler (Ctrl+Z)', onclick: () => undo(false) }, icon('undo')),
      h('button.btn.plain.icon', { id: 'redo-btn', title: 'Rétablir (Ctrl+Y)', onclick: () => undo(true) }, icon('redo')),
      more,
      h('button.btn.primary', { onclick: () => { navigator.clipboard.writeText(url); hud('URL copiée : colle-la dans une source navigateur'); } }, icon('link'), 'Copier l\'URL')),
    h('div.editor', {},
      h('div.stage-col', {}, stage, h('div.dock', {}, dockContent(w))),
      h('div.side-col', {}, h('div.segmented.full', { id: 'tabs', role: 'tablist' }), h('div.inspector', { id: 'inspector' }))));
  renderInspector();
  requestAnimationFrame(fit);
}

// =================================================================== pages

function renderWelcome() {
  setMain(h('div.first', {},
    h('h1', {}, 'Ton live, à ton image.'),
    h('p', {}, 'Crée tes alertes, ton chat et tes widgets, puis colle leur URL dans une source navigateur OBS ou Meld. Tout reste sur ton PC.'),
    h('div', {},
      h('button.btn.primary.lg', { onclick: () => { location.hash = '#/library'; } }, 'Choisir un premier widget'),
      h('button.btn.lg', { onclick: importWidget }, 'Importer'),
      h('button.btn.lg', { onclick: importSESheet }, 'Widget StreamElements'))));
}

/** Temps écoulé, court : « 5 min », « 3 h », « 2 j ». */
function ago(ts) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (!ts || m < 0) return '';
  if (m < 1) return tr('à l\'instant');
  return m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} ${lang === 'fr' ? 'j' : 'd'}`;
}

/** Une ligne d'événement : qui, quoi, quand. */
function evRow(ev, when, { test, fresh } = {}) {
  const label = tr(KIND_LABEL[ev.kind] || ev.kind);
  const { user, ...rest } = ev;
  const detail = describe(rest);
  return h(`div.ev-row${fresh ? '.new' : ''}`, {}, evIcon(ev.kind),
    h('div', {}, h('b', {}, String(user || label)), h('small', {}, [user && label, detail !== '—' && detail].filter(Boolean).join(' · '))),
    test && h('span.test', {}, 'Test'), when && h('time', {}, when));
}

const tallyOf = s => [['Follows', s.follows], ['Subs', s.subs], ['Subs offerts', s.gifts], ['Bits', s.bits], ['Raids', s.raids], ['Points utilisés', s.redeems]];
const tally = s => h('div.tally', {}, tallyOf(s).map(([l, v]) => h('div', {}, h('b', {}, fmtNum(v)), h('small', {}, l))));

/** Met à jour les chiffres sans tout redessiner : seul celui qui change bouge. */
function updateTally(box, s) {
  tallyOf(s).forEach(([, v], i) => {
    const b = box.children[i].firstChild, txt = fmtNum(v);
    if (b.textContent === txt) return;
    b.textContent = txt;
    b.classList.remove('bump');
    void b.offsetWidth;
    b.classList.add('bump');
  });
}

function widgetCard(w) {
  const info = KINDS[w.kind] || KINDS.label;
  const demo = w.kind === 'custom' ? h('div.demo', {}, h('div.nodemo', {}, icon('code'))) : demoStage(w.kind, withDefaults(w.kind, structuredClone(w.settings)));
  return h('a.wcard', { href: `#/w/${w.id}`, 'data-id': w.id, style: `--c:${colorOf(w)}` }, demo,
    h('div.cap', {}, tile(info), h('div', {}, h('b', {}, String(w.name || tr('Sans nom'))), h('small', {}, info.label))));
}

function homeHead() {
  const sb = app.status.sb || {}, on = sb.state === 'connected';
  const title = sb.state === 'auth_failed' ? 'Streamer.bot refuse le mot de passe.' : on ? 'Tout est prêt pour ton live.' : 'Relais attend Streamer.bot.';
  return [
    h('div', {}, h('div.home-state', {}, h(`span.dot.${sb.state || 'connecting'}`), h('span', {}, SB_LABEL[sb.state] || 'Connexion…')), h('h1', {}, title)),
    h('div.home-acts', {},
      sb.state && !on && sb.state !== 'connecting' && h('button.btn', { onclick: () => { location.hash = '#/connection'; } }, icon('plug'), 'Connecter'),
      h('button.btn.primary', { onclick: () => { location.hash = '#/library'; } }, icon('plus'), 'Ajouter un widget')),
  ];
}

const evKey = ev => ev && `${ev.ts || ''}${ev.id || ''}${ev.kind}${ev.user || ''}`;
function homeEvents(prev) {
  const list = (app.state.recent || []).filter(e => ALERT_KINDS[e.kind]).slice(0, 9);
  app.lastEv = evKey(list[0]);
  return list.length ? list.map((ev, i) => evRow(ev, ago(ev.ts), { fresh: i === 0 && prev !== undefined && prev !== app.lastEv }))
    : [h('p.quiet', {}, 'Follows, subs, bits et raids apparaîtront ici dès que Streamer.bot les envoie.')];
}

function renderHome() {
  if (!app.widgets.length) return renderWelcome();
  setMain(h('div.page', {}, h('div.home', {},
    h('div.home-top', { id: 'home-top' }, homeHead()),
    tally(app.state.session || {}),
    h('div.home-grid', {},
      h('section', {}, h('h2', {}, 'Mes widgets'), h('div.wall', {}, app.widgets.map(widgetCard),
        h('a.wcard.add', { href: '#/library' }, h('div.slot', {}, icon('library'), h('span', {}, 'Parcourir la bibliothèque'))))),
      h('section', {}, h('h2', {}, 'Derniers événements'), h('div.evs', { id: 'home-evs' }, homeEvents()))))));
}

let homeTimer;
function refreshHome() {
  clearTimeout(homeTimer);
  homeTimer = setTimeout(() => {
    const evs = $('#home-evs');
    if (!evs) return;
    $('#home-top').replaceChildren(...homeHead().flat());
    updateTally($('.tally'), app.state.session || {});
    evs.replaceChildren(...homeEvents(app.lastEv));
  }, 250);
}

function pageShell(info, title, lead, ...content) {
  return h('div.page', {}, h('div.page-inner', {},
    h('div.hero', {}, h('div', {}, h('h1', {}, title), h('p.lead', { style: 'margin:0' }, lead))),
    ...content));
}

// ----- Activité
const KIND_LABEL = { ...Object.fromEntries(Object.entries(ALERT_KINDS).map(([k, v]) => [k, v.label])), chat: 'Chat', stream_online: 'Début du live', stream_offline: 'Fin du live', giveaway: 'Giveaway', poll: 'Sondage', wheel: 'Roue', boss: 'Boss', credits: 'Générique de fin', scene: 'Scène', counter: 'Compteur', goal: 'Objectif', timer: 'Minuteur', session_reset: 'Session', recent_clear: 'Historique', alert_skip: 'Alerte passée', alert_clear: 'File vidée', custom: 'Custom' };

function describe(ev) {
  const parts = [ev.user, ev.amount != null && ev.amount !== '' ? `${fmtNum(ev.amount)}` : null, ev.reward, ev.recipient && `→ ${ev.recipient}`, ev.message || ev.text].filter(Boolean);
  if (ev.kind === 'counter' || ev.kind === 'goal') parts.push(ev.value != null ? `= ${ev.value}` : `${ev.delta > 0 ? '+' : ''}${ev.delta ?? 1}`);
  if (ev.kind === 'timer') parts.push(ev.action || 'toggle', ev.seconds ? `${ev.seconds} s` : '');
  return parts.filter(Boolean).join(' · ') || '—';
}

async function renderActivity(full) {
  const st = await api('/api/state');
  if (location.hash !== '#/activity') return;
  const s = st.session || {};
  const live = app.feed.slice(0, 60);
  const recent = (st.recent || []).slice(0, 20);
  const rows = (list, none) => [h('div.evs', {}, list.length ? list : h('div.feed-empty', {}, none))];
  const content = [
    h('div', { style: 'display:flex;align-items:center;gap:8px;margin-bottom:10px' }, h('div.group-title', { style: 'margin:0' }, 'Session en cours'), h('span.grow'),
      h('button.btn.sm', {
        onclick: async () => {
          if (await confirmSheet('Commencer une nouvelle session ?', 'Les totaux (follows, subs, bits…) et le plus gros don de bits repartent de zéro. Les objectifs ne sont pas touchés.', 'Nouvelle session', false))
            control({ kind: 'session_reset' }).then(() => hud('Nouvelle session'));
        },
      }, icon('reset'), 'Nouvelle session')),
    tally(s),
    ...group('En direct', rows(live.map(({ ev, test, at }) => evRow(ev, at.toLocaleTimeString(locale()), { test })), 'Aucun événement reçu depuis l\'ouverture de Relais. Ils apparaîtront ici en direct.')),
    ...group('Historique enregistré', rows(recent.map(ev => evRow(ev, ago(ev.ts))), 'Vide pour l\'instant.'), 'C\'est cet historique qu\'utilisent les widgets « Derniers événements » et « Étiquette ».'),
    h('div', { style: 'margin-top:10px' }, h('button.btn.sm', {
      onclick: async () => { if (await confirmSheet('Vider l\'historique ?', 'Les widgets « Derniers événements » et « Étiquette » seront vides.', 'Vider')) control({ kind: 'recent_clear' }); },
    }, icon('trash'), 'Vider l\'historique')),
  ];
  if (full) setMain(pageShell(PAGES.activity, 'Activité', 'Ce que Streamer.bot envoie à Relais, en direct.', ...content));
  else { const inner = $('.page-inner'); if (inner) inner.replaceChildren(inner.firstChild, ...content); }
}

// ----- Médiathèque
async function renderMedia() {
  const grid = h('div.media-grid');
  const fileInput = h('input', { type: 'file', multiple: true, style: 'display:none', onchange: async e => { const inp = e.target; await uploadFiles(inp.files); inp.value = ''; refresh(); } });
  const drop = h('div.dropzone', {}, 'Glisse tes fichiers ici ou ', h('a', { href: '#', onclick: e => { e.preventDefault(); fileInput.click(); } }, 'choisis-les'), ' : images, GIF, vidéos WebM, sons, polices (TTF, OTF, WOFF).');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = async e => { e.preventDefault(); drop.classList.remove('over'); await uploadFiles(e.dataTransfer.files); refresh(); };

  async function refresh() {
    const list = await api('/api/media');
    grid.replaceChildren(...(list.length ? list.map(m => h('div.mtile', {},
      h('div.pic', {}, IMAGE.test(m.name) ? h('img', { src: m.url, loading: 'lazy' }) : VIDEO.test(m.name) ? h('video', { src: m.url, muted: true, autoplay: true, loop: true })
        : AUDIO.test(m.name) ? h('div', { title: 'Écouter', onclick: () => new Audio(m.url).play() }, icon('music')) : icon('font')),
      h('div.info', {}, h('div', { title: m.name }, m.name), h('small', {}, fmtSize(m.size))),
      h('div.acts', {}, h('button.btn.icon.sm', {
        title: 'Supprimer', onclick: async () => {
          if (!await confirmSheet(`Supprimer « ${m.name} » ?`, 'Les widgets qui l\'utilisent ne l\'afficheront plus.', 'Supprimer')) return;
          await api(`/api/media/${encodeURIComponent(m.name)}`, 'DELETE');
          loadUserFonts();
          refresh();
        },
      }, icon('trash')))))
      : [h('div.feed-empty', { style: 'grid-column:1/-1' }, 'Ta médiathèque est vide.')]));
  }
  setMain(pageShell(PAGES.media, 'Médiathèque', 'Les fichiers utilisés par tes widgets. Ils restent sur ton PC.', drop, fileInput, grid));
  refresh();
}

// ----- Streamer.bot
function refreshConnStatus() {
  const el = $('#conn-status');
  if (!el) return;
  const sb = app.status.sb || {};
  el.replaceChildren(h(`span.dot.${sb.state || 'connecting'}`),
    h('div.lbl', {}, SB_LABEL[sb.state] || 'Connexion…', h('small', {}, sb.state === 'connected' && sb.info ? `${sb.info.name || 'Streamer.bot'} ${sb.info.version || ''}` : (sb.detail || ''))));
}

async function renderConnection() {
  const sb = await api('/api/sb');
  if (location.hash !== '#/connection') return;
  const snippet = (title, code) => h('div.cell.stack', {}, h('div.lbl', {}, title),
    h('div.ctl', { style: 'display:flex;gap:8px;align-items:flex-start' }, h('div.code', { style: 'flex:1' }, code),
      h('button.btn.icon.sm', { title: 'Copier', onclick: () => { navigator.clipboard.writeText(code); hud('Code copié'); } }, icon('copy'))));
  const cs = (o) => `CPH.WebsocketBroadcastJson("${JSON.stringify(o).replace(/"/g, '\\"')}");`;
  setMain(pageShell(PAGES.connection, 'Streamer.bot', 'Relais écoute Streamer.bot et transmet les événements à tes widgets.',
    ...group('Connexion', [
      h('div.cell', { id: 'conn-status', style: 'gap:10px' }),
      field(sb, 'host', { label: 'Adresse' }),
      field(sb, 'port', { label: 'Port', type: 'number', min: 1, max: 65535 }),
      field(sb, 'endpoint', { label: 'Chemin' }),
      h('div.cell', {}, h('div.lbl', {}, 'Mot de passe', h('small', {}, 'Seulement si l\'authentification est activée')),
        h('div.ctl', {}, h('input', { type: 'password', value: sb.password, style: 'width:200px', oninput: e => { sb.password = e.target.value; } }))),
      h('div.cell', {}, h('span.grow'), h('button.btn.primary', {
        onclick: async () => { await api('/api/sb', 'PUT', { ...sb, port: Number(sb.port) || 8080 }); hud('Enregistré, reconnexion…'); },
      }, 'Enregistrer et se reconnecter')),
    ]),
    ...group('Activer le serveur WebSocket', [h('ol.steps', {},
      h('li', {}, 'Dans Streamer.bot, ouvre ', h('b', {}, 'Servers/Clients › WebSocket Server'), '.'),
      h('li', {}, 'Coche ', h('b', {}, 'Auto Start'), ', garde ', h('b', {}, '127.0.0.1'), ' et le port ', h('b', {}, '8080'), ', puis ', h('b', {}, 'Start Server'), '.'),
      h('li', {}, 'Si tu actives l\'authentification, recopie le mot de passe ci-dessus.'),
      h('li', {}, 'Le voyant passe au vert. Follows, subs, bits, raids, points et chat arrivent tout seuls.'))]),
    ...group('Piloter Relais depuis une action', [
      snippet('Déclencher une alerte', cs({ kind: 'follow', user: 'Lina' })),
      snippet('Train de la hype (hypestart, hypelevel ou hypeend)', cs({ kind: 'hypelevel', level: 3, user: 'Lina' })),
      snippet('Compteur +1 (par nom du widget)', cs({ kind: 'counter', name: tr('Compteur'), delta: 1 })),
      snippet('Minuteur : ajouter 60 secondes', cs({ kind: 'timer', name: tr('Minuteur'), action: 'add', seconds: 60 })),
      snippet('Objectif : fixer la valeur', cs({ kind: 'goal', name: tr('Objectif'), value: 42 })),
      snippet('Passer l\'alerte en cours', cs({ kind: 'alert_skip' })),
      snippet('Giveaway : ouvrir, fermer ou tirer au sort', cs({ kind: 'giveaway', action: 'draw' })),
      snippet('Sondage : lancer ou arrêter', cs({ kind: 'poll', action: 'start' })),
      snippet('Lancer la roue', cs({ kind: 'wheel' })),
      snippet('Boss : infliger des dégâts', cs({ kind: 'boss', damage: 50, user: 'Lina' })),
      snippet('Relancer le générique', cs({ kind: 'credits' })),
    ], 'Ajoute une sous-action « Execute C# Code » dans ton action. « name » est le nom du widget dans Relais (ou son identifiant). Actions du minuteur : start, pause, toggle, reset, add, set. Du giveaway : open, close, draw, reset. Du sondage : start, stop, reset.')));
  refreshConnStatus();
}

// ----- Réglages
async function renderSettings() {
  const auto = await api('/api/autostart').catch(() => ({ enabled: false }));
  const status = await api('/api/status');
  if (location.hash !== '#/settings') return;
  const portWarn = status.port !== status.configuredPort;
  setMain(pageShell(PAGES.settings, 'Réglages', 'Préférences de l\'application.',
    ...group('Démarrage', [
      h('div.cell', {}, h('div.lbl', {}, 'Lancer Relais avec Windows', h('small', {}, 'Relais démarre réduit dans la zone de notification')),
        h('div.ctl', {}, h('label.switch', {}, h('input', {
          type: 'checkbox', checked: auto.enabled, onchange: async e => {
            try { await api('/api/autostart', 'PUT', { enabled: e.target.checked }); hud(e.target.checked ? 'Lancement au démarrage activé' : 'Lancement au démarrage désactivé'); }
            catch { hud('Impossible de modifier ce réglage', false); e.target.checked = !e.target.checked; }
          },
        }), h('span')))),
    ], 'Fermer la fenêtre ne quitte pas Relais : il reste dans la zone de notification pour que tes widgets continuent de fonctionner.'),
    ...group('Widgets', [
      h('div.cell', {}, h('div.lbl', {}, 'Importer un widget', h('small', {}, 'Fichier .relais.json exporté depuis Relais')), h('div.ctl', {}, h('button.btn', { onclick: importWidget }, icon('import'), 'Importer…'))),
      h('div.cell', {}, h('div.lbl', {}, 'Importer un widget StreamElements', h('small', {}, '.zip, dossier, fichiers ou code copié depuis l\'éditeur StreamElements')), h('div.ctl', {}, h('button.btn', { onclick: importSESheet }, icon('code'), 'Importer…'))),
      h('div.cell', {}, h('div.lbl', {}, 'Dossier des données', h('small', {}, 'Réglages, état et médiathèque')), h('div.ctl', {}, h('button.btn', { onclick: () => api('/api/open-data', 'POST') }, icon('folder'), 'Ouvrir'))),
    ]),
    ...updateGroup(),
    ...group('Langue', [
      h('div.cell', {}, h('div.lbl', {}, 'Langue'), h('div.ctl', {}, h('select', {
        onchange: async e => { await api('/api/lang', 'PUT', { lang: e.target.value }).catch(() => {}); location.reload(); },
      }, [['', tr('Automatique (Windows)')], ...Object.entries(LANGS)].map(([v, l]) => h('option', { value: v, selected: v === chosenLang() }, l))))),
    ]),
    ...group('À propos', [
      h('div.cell', {}, h('div.lbl', {}, 'Version'), h('div.ctl', { style: 'color:var(--text2)' }, status.version)),
      h('div.cell', {}, h('div.lbl', {}, 'Adresse des widgets', portWarn && h('small', { style: 'color:var(--orange)' }, `Le port ${status.configuredPort} était occupé : port temporaire utilisé.`)),
        h('div.ctl', { style: 'color:var(--text2)' }, `http://127.0.0.1:${status.port}`)),
    ])));
}

// =================================================================== démarrage

async function init() {
  const status = await api('/api/status');
  setLang(status.lang || '');
  app.port = status.port;
  app.version = status.version;
  app.status.sb = status.sb;
  app.widgets = await api('/api/widgets');
  app.channel = status.channel; app.autoUpdate = status.autoUpdate;
  app.update = await api('/api/update').catch(() => app.update);
  app.state = await api('/api/state').catch(() => ({}));
  await loadUserFonts();
  route();
  connectWs();
}

init();
