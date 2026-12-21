// Styles et bibliothèque de widgets.
//
// Un « style » est une identité visuelle (police, couleurs, matière) qui s'applique à tous les
// types de widgets : c'est ce qui permet de garder un live cohérent. Un style ne touche jamais
// aux textes ni aux médias.
import { withDefaults } from '/static/defaults.js';
import { def as t, trDeep } from '/editor/i18n.js';

/** Contour en ombres portées : lisible aussi dans les anciennes versions du navigateur d'OBS. */
const outline = (px, c) => 'text-shadow: ' + Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2;
  return `${(Math.cos(a) * px).toFixed(1)}px ${(Math.sin(a) * px).toFixed(1)}px 0 ${c}`;
}).join(', ') + ' !important;';

/**
 * bare : les widgets d'une ligne (étiquette, horloge…) n'ont pas de fond.
 * pill : arrondi des widgets d'une ligne. fs : échelle de la police, pour que toutes
 * les polices paraissent de la même taille. box / text : CSS des panneaux et des textes.
 */
export const STYLES = {
  relais: { name: 'Relais', desc: t('Doux et lisible', 'Soft and readable'), font: 'Outfit', weight: 700, color: '#ffffff', accent: '#b79bff', accent2: '#ff8ad8', msg: '#d9d3ea', bg: '#1b1433', op: 92, radius: 24, pill: 99, wheel: '#8b6cff, #ff7ad9, #5e5ce6, #ff9f6b, #41c7c7, #c77dff',
    box: 'background-image: linear-gradient(160deg, rgba(255,255,255,.13), transparent 55%); box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.12), 0 3px 8px rgba(0,0,0,.25);', anim: 'pop', fx: 'confetti', scene: ['#150f2b', '#6d3bea', '#e0559f'], bgScene: 'aurora', look: 'gradient' },
  minimal: { name: 'Minimal', desc: t('Juste l\'essentiel', 'Just the essentials'), font: 'Poppins', weight: 600, color: '#ffffff', accent: '#ffd60a', accent2: '#ff9f0a', msg: '#e2e2e6', bg: '#101014', op: 72, radius: 14, bare: true, shadow: true, wheel: '#2c2c30, #ffd60a, #48484c, #ff9f0a', anim: 'fade', fx: 'none', scene: ['#101014', '#2c2c32', '#44444c'], bgScene: 'gradient', look: 'corners' },
  neon: { name: t('Néon', 'Neon'), desc: t('Lueurs cyan et rose', 'Cyan and pink glow'), font: 'Orbitron', weight: 700, fs: .82, color: '#ffffff', accent: '#27e7ff', accent2: '#ff3fd0', msg: '#c5f6ff', bg: '#070a1c', op: 88, radius: 12, wheel: '#0b1c3a, #2a0f45, #06343f, #3d0a35',
    box: 'border: 2px solid var(--accent); box-shadow: 0 0 16px var(--accent), inset 0 0 14px rgba(39,231,255,.25);', text: 'text-shadow: 0 0 8px var(--accent), 0 0 22px var(--accent) !important;', anim: 'zoom', fx: 'none', scene: ['#070a1c', '#0b5cff', '#ff3fd0'], bgScene: 'grid', look: 'glow' },
  pixel: { name: 'Pixel', desc: t('Console rétro', 'Retro console'), font: 'Press Start 2P', weight: 400, fs: .56, color: '#ffffff', accent: '#ffe14d', accent2: '#ff6b9a', msg: '#cfd3ff', bg: '#23215a', op: 100, radius: 0, wheel: '#3d3a9e, #ff6b9a, #ffe14d, #35c7a4', lh: 1.55,
    box: 'border: 4px solid #ffffff; box-shadow: 0 0 0 3px #14132b, 5px 5px 0 3px rgba(0,0,0,.35);', anim: 'slide-down', fx: 'stars', scene: ['#14132b', '#3d3a9e', '#ff6b9a'], bgScene: 'stripes', look: 'solid' },
  bonbon: { name: t('Bonbon', 'Candy'), desc: t('Pastel et rond', 'Pastel and round'), font: 'Fredoka', weight: 600, color: '#5a3450', accent: '#f0428f', accent2: '#9b6bff', msg: '#8b6480', bg: '#fff3f9', light: true, op: 100, radius: 30, pill: 99, wheel: '#ff8fbf, #ffd166, #a5e3c5, #9bc9ff, #cdaaff, #ffb08f',
    box: 'box-shadow: inset 0 0 0 4px #ffc3dc, 0 7px 0 #ff9cc6;', anim: 'bounce', fx: 'hearts', scene: ['#ffd9ea', '#ffb3d5', '#cdb8ff'], bgScene: 'dots', look: 'solid', track: '#f0428f' },
  bd: { name: t('Bande dessinée', 'Comic book'), desc: t('Contours épais', 'Thick outlines'), font: 'Luckiest Guy', weight: 400, color: '#ffffff', accent: '#ffd928', accent2: '#ff4f42', msg: '#ffffff', bg: '#2f63ff', op: 100, radius: 18, wheel: '#ff4f42, #ffd928, #2f63ff, #25c26e, #ff8a1f, #a24bff',
    box: 'border: 5px solid #15151c; box-shadow: 5px 5px 0 #15151c;', text: outline(3.5, '#15151c') + ' letter-spacing: .02em;', anim: 'bounce', fx: 'stars', scene: ['#ffd928', '#ff8a1f', '#ff4f42'], bgScene: 'stripes', look: 'solid' },
  affiche: { name: t('Affiche', 'Poster'), desc: t('Esprit compétition', 'Esports feel'), font: 'Bebas Neue', weight: 400, fs: 1.18, color: '#ffffff', accent: '#ff4747', accent2: '#ffb020', msg: '#cdd2dc', bg: '#0e1118', op: 95, radius: 0, wheel: '#ff4747, #1b2030, #ffb020, #343c52',
    box: 'border-left: 8px solid var(--accent); clip-path: polygon(0 0, 100% 0, calc(100% - 20px) 100%, 0 100%); padding-right: calc(var(--pad) + 24px) !important;', text: 'letter-spacing: .035em;', anim: 'slide-right', fx: 'none', scene: ['#0e1118', '#a3182a', '#ff4747'], bgScene: 'gradient', look: 'corners' },
  soir: { name: t('Grand soir', 'Gala'), dim: true, desc: t('Serif et filets dorés', 'Serif with gold lines'), font: 'Playfair Display', weight: 600, color: '#f8f0e1', accent: '#ecc982', accent2: '#b8893a', msg: '#d8cdb8', bg: '#15110c', op: 94, radius: 3, wheel: '#3a2c1a, #b8893a, #221a10, #ecc982',
    box: 'box-shadow: inset 0 0 0 1px #ecc982, inset 0 0 0 5px #15110c, inset 0 0 0 6px rgba(236,201,130,.45);', anim: 'fade', fx: 'none', scene: ['#15110c', '#4a3516', '#b8893a'], bgScene: 'aurora', look: 'double' },
  carnet: { name: t('Carnet', 'Notebook'), desc: t('Écrit à la main', 'Handwritten'), font: 'Caveat', weight: 700, fs: 1.28, color: '#3a3024', accent: '#c4442b', accent2: '#2b7397', msg: '#5f5342', bg: '#fff7da', light: true, op: 100, radius: 3, wheel: '#f6c667, #9fd0c6, #f29c8f, #b7c4ea',
    box: 'background-image: repeating-linear-gradient(transparent 0 1.18em, rgba(50,110,160,.17) 1.18em calc(1.18em + 1px)); box-shadow: 0 3px 8px rgba(0,0,0,.28); rotate: -1deg;', anim: 'slide-up', fx: 'none', scene: ['#fff7da', '#f6d98b', '#f2b39c'], bgScene: 'dots', look: 'double', track: '#3a3024' },
  foret: { name: t('Forêt', 'Forest'), desc: t('Vert et chaleureux', 'Green and cosy'), font: 'Nunito', weight: 800, color: '#f4f8ea', accent: '#b5e878', accent2: '#ffd98a', msg: '#cfdcc4', bg: '#1f3b2d', op: 96, radius: 20, pill: 99, wheel: '#3f7a52, #b5e878, #8a5a35, #ffd98a, #2a5a4a',
    box: 'box-shadow: inset 0 0 0 3px #4a7d59, 0 6px 0 #10241a;', anim: 'slide-up', fx: 'none', scene: ['#12251b', '#2f6b48', '#8fae4a'], bgScene: 'aurora', look: 'solid' },
  givre: { name: t('Givre', 'Frost'), desc: t('Clair et moderne', 'Light and modern'), font: 'Space Grotesk', weight: 700, color: '#0f2744', accent: '#0a6cf0', accent2: '#00a9c7', msg: '#4a6079', bg: '#f4faff', light: true, op: 97, radius: 16, wheel: '#bfe3ff, #0a6cf0, #d9f3f7, #00a9c7',
    box: 'box-shadow: inset 0 0 0 1px rgba(10,108,240,.18), 0 3px 8px rgba(10,40,80,.2);', anim: 'slide-up', fx: 'none', scene: ['#dff1ff', '#9fd4ff', '#b5f0ea'], bgScene: 'aurora', look: 'solid', track: '#0f2744' },
  terminal: { name: 'Terminal', dim: true, desc: t('Écran vert', 'Green screen'), font: 'VT323', weight: 400, fs: 1.3, color: '#93ff80', accent: '#e2ff7a', accent2: '#3fdcab', msg: '#6fd45f', bg: '#051105', op: 94, radius: 5, wheel: '#0c2a0c, #1f5a1a, #123f2e, #35701a',
    box: 'background-image: repeating-linear-gradient(rgba(255,255,255,.05) 0 1px, transparent 1px 4px); box-shadow: inset 0 0 0 1.5px #2f7a2a, 0 0 14px rgba(60,255,60,.2);', text: 'text-shadow: 0 0 8px rgba(90,255,80,.75) !important;', anim: 'fade', fx: 'none', scene: ['#051105', '#0f3a0f', '#1f6a1a'], bgScene: 'grid', look: 'corners' },
};

/** Widgets d'une seule ligne, par opposition aux panneaux. */
const LINE = ['label', 'counter', 'timer', 'clock', 'socials', 'welcome', 'frame'];
/** Types sans style de texte. */
export const NO_STYLE = ['custom', 'emotes', 'ambience'];

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function over(dst, src) {
  for (const [k, v] of Object.entries(src)) {
    if (isObj(v) && isObj(dst[k])) over(dst[k], v);
    else dst[k] = structuredClone(v);
  }
  return dst;
}

/** Ce qu'un style change dans les réglages d'un type de widget. */
function styleFor(kind, s) {
  const sel = kind === 'alerts' ? '.carded .alert' : kind === 'chat' ? '.bubble .line' : '.tw, .panel';
  const txt = kind === 'alerts' ? '.alert .title, .alert .msg' : kind === 'chat' ? '.line' : '.tw, .panel, .roll, .mid, .result';
  const css = [
    s.fs && `:root { --fs: ${s.fs}; }`,
    kind === 'chat' && `:root { --accent: ${s.accent}; --accent2: ${s.accent2}; --pad: 12px; }`,
    kind === 'ticker' ? `.ticker { border: solid ${s.accent}; border-width: 2px 0; }` : s.box && `${sel} { ${s.box} }`,
    s.text && `${txt} { ${s.text} }`,
    s.lh && `${txt} { line-height: ${s.lh}; }`,
    kind === 'poll' && (s.light || s.dim) && '.fillbar { opacity: .38 !important; }',
    // Les pseudos clairs restent lisibles sur un fond clair.
    kind === 'chat' && s.light && '.line .name { filter: brightness(.68) saturate(1.4); }',
  ].filter(Boolean).join('\n');
  const base = { font: s.font, weight: s.weight, color: s.color, accent: s.accent, accent2: s.accent2, shadow: !!s.shadow };
  if (kind === 'alerts') {
    return { style: { ...base, msgColor: s.msg, icon: true, kicker: true, fx: s.fx, animIn: s.anim, animOut: 'fade', card: !s.bare, cardColor: s.bg, cardOpacity: s.op, cardRadius: Math.min(40, s.radius) }, css };
  }
  if (kind === 'chat') {
    return { font: s.font, color: s.color, nameWeight: s.weight, bubble: !s.bare, bubbleColor: s.bg, bubbleOpacity: s.op, radius: Math.min(18, s.radius), shadow: !!s.shadow, css };
  }
  const line = LINE.includes(kind);
  const out = { style: { ...base, bg: !(s.bare && (line || kind === 'eventlist' || kind === 'goal')), bgColor: s.bg, bgOpacity: s.op, radius: kind === 'ticker' ? 0 : line ? s.pill ?? s.radius : kind === 'eventlist' ? Math.min(16, s.radius) : s.radius }, css };
  if (kind === 'goal') Object.assign(out, { barColor: s.accent, barColor2: s.accent2, trackColor: s.track || '#ffffff', barRadius: s.radius ? 99 : 0 });
  if (kind === 'wheel') out.colors = s.wheel;
  if (kind === 'scene') {
    Object.assign(out, { color1: s.scene[0], color2: s.scene[1], color3: s.scene[2], background: s.bgScene });
    out.style.bg = false;
  }
  if (kind === 'frame') out.look = s.look;
  if (kind === 'credits' || kind === 'wheel') out.style.bg = false;
  // Sur fond transparent, un texte foncé serait illisible sur un jeu.
  if (kind === 'credits' && s.light) Object.assign(out.style, { color: '#ffffff', shadow: true });
  return out;
}

/** Styles proposés pour un type de widget. */
export const themesFor = kind => (NO_STYLE.includes(kind) ? [] : Object.entries(STYLES).map(([id, s]) => ({ id, name: s.name, desc: s.desc })));

/** Applique un style par-dessus les réglages (les textes et les médias ne changent pas). */
export const applyTheme = (kind, settings, id) => over(settings, styleFor(kind, STYLES[id]));

export const GOAL_BARS = [
  { name: 'Violet', colors: ['#a970ff', '#ff7ad9'] }, { name: 'Menthe', colors: ['#30d158', '#64d2ff'] }, { name: 'Feu', colors: ['#ff9f0a', '#ff375f'] },
  { name: 'Or', colors: ['#ffd60a', '#ff9f0a'] }, { name: 'Glace', colors: ['#64d2ff', '#5e5ce6'] },
];

// =================================================================== bibliothèque

export const CATEGORIES = {
  alerts: t('Alertes', 'Alerts'), chat: 'Chat', goals: t('Objectifs et compteurs', 'Goals and counters'), info: t('Infos à l\'écran', 'On-screen info'),
  games: t('Jeux du chat', 'Chat games'), community: t('Communauté', 'Community'), scenes: t('Scènes et décor', 'Scenes and decor'),
};

/** [catégorie, type, style, nom, description, réglages, mots-clés] */
const E = (cat, kind, style, name, desc, set = {}, tags = '') => ({ id: `${kind}-${style || 'x'}-${name}`, cat, kind, style, name, desc, set, tags });
const alert = (layout, more = {}) => ({ style: { layout, imageSize: 260, ...more } });

export const LIBRARY = [
  E('alerts', 'alerts', 'relais', t('Alerte douce', 'Soft alert'), t('Une carte violette et des confettis.', 'A purple card with confetti.'), alert('side')),
  E('alerts', 'alerts', 'bonbon', t('Alerte bonbon', 'Candy alert'), t('Pastel, avec une pluie de cœurs.', 'Pastel, with a burst of hearts.'), alert('stack')),
  E('alerts', 'alerts', 'pixel', t('Alerte pixel', 'Pixel alert'), t('Une boîte de dialogue de jeu rétro.', 'A retro game dialog box.'), alert('side')),
  E('alerts', 'alerts', 'neon', t('Alerte néon', 'Neon alert'), t('Un cadre lumineux cyan et rose.', 'A glowing cyan and pink frame.'), alert('stack')),
  E('alerts', 'alerts', 'bd', t('Alerte BD', 'Comic alert'), t('Gros contours et rebond.', 'Thick outlines and a bounce.'), alert('stack')),
  E('alerts', 'alerts', 'affiche', t('Alerte compétition', 'Esports alert'), t('Un bandeau qui glisse depuis la gauche.', 'A banner sliding in from the left.'), alert('side')),
  E('alerts', 'alerts', 'soir', t('Alerte grand soir', 'Gala alert'), t('Élégante, avec des filets dorés.', 'Elegant, with gold lines.'), alert('stack')),
  E('alerts', 'alerts', 'carnet', t('Alerte carnet', 'Notebook alert'), t('Un petit mot sur une page de cahier.', 'A little note on a notebook page.'), alert('side')),
  E('alerts', 'alerts', 'foret', t('Alerte forêt', 'Forest alert'), t('Verte et chaleureuse.', 'Green and cosy.'), alert('side')),
  E('alerts', 'alerts', 'givre', t('Alerte claire', 'Light alert'), t('Une carte blanche et bleue.', 'A white and blue card.'), alert('side')),
  E('alerts', 'alerts', 'minimal', t('Alerte minimale', 'Minimal alert'), t('Du texte, sans fond.', 'Text only, no background.'), alert('text')),

  E('chat', 'chat', 'relais', t('Chat en bulles', 'Bubble chat'), t('Des bulles sombres et arrondies.', 'Dark, rounded bubbles.')),
  E('chat', 'chat', 'minimal', t('Chat transparent', 'Transparent chat'), t('Juste le texte, posé sur le jeu.', 'Just text over your game.')),
  E('chat', 'chat', 'bonbon', t('Chat bonbon', 'Candy chat'), t('Des bulles roses toutes rondes.', 'Round pink bubbles.')),
  E('chat', 'chat', 'givre', t('Chat clair', 'Light chat'), t('Façon messagerie, fond blanc.', 'Messaging style on white.')),
  E('chat', 'chat', 'pixel', t('Chat pixel', 'Pixel chat'), t('Des boîtes de dialogue rétro.', 'Retro dialog boxes.')),
  E('chat', 'chat', 'neon', t('Chat néon', 'Neon chat'), t('Des messages au bord lumineux.', 'Messages with glowing edges.')),
  E('chat', 'chat', 'terminal', t('Chat terminal', 'Terminal chat'), t('Du texte vert sur écran noir.', 'Green text on a black screen.')),
  E('chat', 'chat', 'bd', t('Chat BD', 'Comic chat'), t('Des cases aux gros contours.', 'Panels with thick outlines.')),

  E('goals', 'goal', 'relais', t('Barre de follows', 'Follower bar'), t('La barre avance à chaque follow.', 'The bar moves with every follow.'), { title: t('Objectif de follows', 'Follower goal'), source: 'follows' }),
  E('goals', 'goal', 'neon', t('Anneau de subs', 'Sub ring'), t('Un objectif rond, pour un coin de l\'écran.', 'A round goal for a corner of the screen.'), { title: t('Objectif de subs', 'Sub goal'), source: 'subs', target: 50, shape: 'ring', height: 44 }, 'cercle circle'),
  E('goals', 'goal', 'pixel', t('Barre de bits', 'Bits bar'), t('Comme une barre de vie de jeu rétro.', 'Like a retro health bar.'), { title: t('Objectif de bits', 'Bits goal'), source: 'bits', target: 5000 }),
  E('goals', 'goal', 'bonbon', t('Objectif bonbon', 'Candy goal'), t('Pastel, pour les follows.', 'Pastel, for follows.'), { title: t('Objectif de follows', 'Follower goal') }),
  E('goals', 'goal', 'foret', t('Anneau forêt', 'Forest ring'), t('Un objectif rond et vert.', 'A round green goal.'), { title: t('Objectif de follows', 'Follower goal'), shape: 'ring', height: 44 }, 'cercle circle'),
  E('goals', 'counter', 'pixel', t('Compteur de morts', 'Death counter'), t('+1 depuis Relais ou Streamer.bot.', '+1 from Relais or Streamer.bot.'), { template: t('Morts : {count}', 'Deaths: {count}'), style: { size: 44 } }),
  E('goals', 'counter', 'affiche', t('Compteur de victoires', 'Win counter'), t('Pour les soirées classées.', 'For ranked nights.'), { template: t('Victoires : {count}', 'Wins: {count}') }),
  E('goals', 'timer', 'minimal', t('Compte à rebours', 'Countdown'), t('Simple et grand.', 'Simple and big.'), {}, 'minuteur timer'),
  E('goals', 'timer', 'neon', 'Subathon', t('Chaque sub, bit ou follow ajoute du temps.', 'Every sub, bit or follow adds time.'), { minutes: 120, subathon: true, perSub: 300, perBits: 60, perFollow: 15 }, 'minuteur timer'),

  E('info', 'eventlist', 'relais', t('Derniers événements', 'Recent events'), t('Follows, subs, bits et raids récents.', 'Latest follows, subs, bits and raids.')),
  E('info', 'eventlist', 'affiche', t('Fil compétition', 'Esports feed'), t('La même liste, version tournoi.', 'The same list, tournament style.')),
  E('info', 'eventlist', 'givre', t('Événements en ligne', 'Event row'), t('Côte à côte, pour le bas de l\'écran.', 'Side by side, for the bottom of the screen.'), { direction: 'row', max: 3 }),
  E('info', 'label', 'relais', t('Dernier follow', 'Latest follow'), t('Le pseudo de la dernière personne.', 'The latest person\'s name.'), { source: 'latest_follow', template: t('Dernier follow : {user}', 'Latest follow: {user}') }),
  E('info', 'label', 'foret', t('Dernier sub', 'Latest sub'), t('Avec réabonnements et subs offerts.', 'Including resubs and gift subs.'), { source: 'latest_anysub', template: t('Dernier sub : {user}', 'Latest sub: {user}') }),
  E('info', 'label', 'soir', t('Top bits', 'Top cheer'), t('Le plus gros don de bits de la session.', 'The biggest cheer of the session.'), { source: 'top_cheer', template: t('Top bits : {user} · {amount}', 'Top cheer: {user} · {amount}') }),
  E('info', 'ticker', 'affiche', t('Bandeau d\'infos', 'News ticker'), t('Tes messages et les derniers noms défilent.', 'Your messages and latest names scroll by.'), {}, 'ticker défilant'),
  E('info', 'ticker', 'relais', t('Bandeau doux', 'Soft ticker'), t('Le même, aux couleurs de Relais.', 'The same, in Relais colors.'), {}, 'ticker défilant'),
  E('info', 'clock', 'minimal', t('Horloge', 'Clock'), t('L\'heure de ton PC.', 'Your PC\'s time.'), {}, 'heure time'),
  E('info', 'clock', 'pixel', t('Durée du live', 'Stream uptime'), t('Depuis combien de temps tu es en live.', 'How long you have been live.'), { mode: 'uptime', seconds: true, template: 'LIVE {time}' }, 'uptime'),
  E('info', 'clock', 'soir', t('Date du jour', 'Today\'s date'), t('Le jour et le mois en toutes lettres.', 'The day and month written out.'), { mode: 'date', style: { size: 38 } }),
  E('info', 'socials', 'relais', t('Réseaux en rotation', 'Rotating socials'), t('Tes liens, un par un.', 'Your links, one at a time.'), {}, 'discord tiktok instagram youtube'),
  E('info', 'socials', 'bonbon', t('Réseaux en liste', 'Socials list'), t('Tous tes liens, les uns sous les autres.', 'All your links, stacked.'), { mode: 'list' }, 'discord tiktok instagram youtube'),

  E('games', 'boss', 'relais', t('Combat de boss', 'Boss fight'), t('Le chat le tape avec ses follows, subs et bits.', 'Chat hits it with follows, subs and bits.'), {}, 'jeu game monstre'),
  E('games', 'boss', 'pixel', t('Boss rétro', 'Retro boss'), t('Le même combat, version console.', 'The same fight, console style.'), { name: t('Glitchor', 'Glitchor') }, 'jeu game monstre'),
  E('games', 'wheel', 'relais', t('Roue des défis', 'Challenge wheel'), t('Elle tourne avec tes points de chaîne.', 'Spins with your channel points.'), {}, 'roulette spin'),
  E('games', 'wheel', 'bonbon', t('Roue bonbon', 'Candy wheel'), t('Une roue pastel à remplir comme tu veux.', 'A pastel wheel to fill as you like.'), {}, 'roulette spin'),
  E('games', 'wheel', 'bd', t('Roue BD', 'Comic wheel'), t('Des couleurs vives, façon fête foraine.', 'Bright funfair colors.'), {}, 'roulette spin'),
  E('games', 'poll', 'relais', t('Sondage du chat', 'Chat poll'), t('Le chat vote avec 1, 2 ou 3. Même sans affiliation.', 'Chat votes with 1, 2 or 3. No affiliate needed.'), {}, 'vote'),
  E('games', 'poll', 'affiche', t('Vote express', 'Quick vote'), t('Deux choix, trente secondes.', 'Two choices, thirty seconds.'), { question: t('On continue ?', 'Keep going?'), options: t('Oui\nNon', 'Yes\nNo'), seconds: 30 }, 'sondage'),
  E('games', 'giveaway', 'relais', 'Giveaway', t('Inscription par le chat et tirage animé.', 'Chat entries and an animated draw.'), {}, 'concours tirage raffle'),
  E('games', 'giveaway', 'bd', t('Tirage BD', 'Comic raffle'), t('Le même tirage, en plus bruyant.', 'The same draw, but louder.'), {}, 'giveaway concours raffle'),

  E('community', 'credits', 'relais', t('Générique de fin', 'End credits'), t('Remercie tous ceux qui ont participé au live.', 'Thanks everyone who took part in the stream.'), {}, 'crédits'),
  E('community', 'credits', 'soir', t('Générique cinéma', 'Movie credits'), t('Serif et doré, comme au cinéma.', 'Serif and gold, like at the movies.'), { title: t('Fin', 'The End') }, 'crédits'),
  E('community', 'credits', 'pixel', t('Générique arcade', 'Arcade credits'), t('Comme à la fin d\'un vieux jeu.', 'Like the end of an old game.'), { title: 'Game Over' }, 'crédits'),
  E('community', 'leaderboard', 'relais', t('Top du chat', 'Top chatters'), t('Les plus bavards de la session.', 'The chattiest viewers of the session.'), {}, 'classement'),
  E('community', 'leaderboard', 'soir', t('Top des bits', 'Top cheerers'), t('Les plus gros soutiens en bits.', 'Your biggest cheerers.'), { title: t('Top des bits', 'Top cheerers'), metric: 'bits', max: 3 }, 'classement'),
  E('community', 'leaderboard', 'bonbon', t('Top des cadeaux', 'Top gifters'), t('Ceux qui ont offert le plus de subs.', 'Who gifted the most subs.'), { title: t('Top des cadeaux', 'Top gifters'), metric: 'gifts', max: 3 }, 'classement subs'),
  E('community', 'welcome', 'relais', t('Bienvenue', 'Welcome'), t('Salue chaque personne à son premier message.', 'Greets everyone on their first message.')),
  E('community', 'welcome', 'carnet', t('Petit mot d\'accueil', 'Welcome note'), t('Le même, écrit à la main.', 'The same, handwritten.')),
  E('community', 'emotes', '', t('Pluie d\'emotes', 'Emote rain'), t('Les emotes du chat tombent sur l\'écran.', 'Chat emotes fall across the screen.')),
  E('community', 'emotes', '', t('Emotes flottantes', 'Floating emotes'), t('Elles montent doucement, comme des bulles.', 'They rise gently, like bubbles.'), { mode: 'float' }),
  E('community', 'emotes', '', t('Feu d\'artifice d\'emotes', 'Emote fireworks'), t('Elles jaillissent du centre de l\'écran.', 'They burst from the middle of the screen.'), { mode: 'burst', duration: 3 }),

  E('scenes', 'scene', 'relais', t('Le live commence', 'Starting soon'), t('Écran d\'attente avec compte à rebours.', 'Waiting screen with a countdown.')),
  E('scenes', 'scene', 'neon', t('Départ rétro', 'Retro start'), t('Une grille néon des années 80.', 'An 80s neon grid.'), { particles: 'none' }),
  E('scenes', 'scene', 'foret', 'Pause', t('« Je reviens », avec des lucioles.', '“Be right back”, with fireflies.'), { title: t('Petite pause', 'Quick break'), subtitle: t('Je reviens tout de suite', 'I\'ll be right back'), countdown: false, particles: 'fireflies' }, 'brb'),
  E('scenes', 'scene', 'bonbon', t('Pause bonbon', 'Candy break'), t('Des pois pastel et des cœurs.', 'Pastel dots and hearts.'), { title: t('Je reviens !', 'Be right back!'), subtitle: t('Le temps d\'un goûter', 'Just a snack break'), minutes: 3, particles: 'hearts' }, 'brb'),
  E('scenes', 'scene', 'soir', t('Fin du live', 'Stream ending'), t('Pour dire au revoir en beauté.', 'Say goodbye in style.'), { title: t('Merci et à bientôt', 'Thanks, see you soon'), subtitle: t('Bonne nuit à tous', 'Good night everyone'), countdown: false, particles: 'stars' }),
  E('scenes', 'frame', 'relais', t('Cadre dégradé', 'Gradient frame'), t('Un contour de caméra animé.', 'An animated camera border.'), {}, 'webcam caméra'),
  E('scenes', 'frame', 'neon', t('Cadre néon', 'Neon frame'), t('Un contour lumineux avec ton pseudo.', 'A glowing border with your name.'), { label: t('Ton pseudo', 'Your name') }, 'webcam caméra'),
  E('scenes', 'frame', 'affiche', t('Cadre en coins', 'Corner frame'), t('Quatre coins, façon viseur.', 'Four viewfinder corners.'), {}, 'webcam caméra'),
  E('scenes', 'frame', 'bd', t('Cadre BD', 'Comic frame'), t('Un trait jaune et une étiquette.', 'A yellow line and a name tag.'), { label: t('Ton pseudo', 'Your name'), radius: 20 }, 'webcam caméra'),
  ...[['snow', t('Neige', 'Snow')], ['petals', t('Pétales', 'Petals')], ['fireflies', t('Lucioles', 'Fireflies')], ['hearts', t('Cœurs', 'Hearts')], ['stars', t('Étoiles', 'Stars')], ['bubbles', t('Bulles de savon', 'Soap bubbles')], ['confetti', t('Confettis', 'Confetti')], ['rain', t('Pluie', 'Rain')]]
    .map(([type, name]) => E('scenes', 'ambience', '', name, t('Une ambiance à poser par-dessus ta scène.', 'An effect to lay over your scene.'), { type, density: { fireflies: 45, bubbles: 40, hearts: 40, confetti: 60 }[type] || 90 }, 'ambiance particules overlay')),
];

/** Ensembles prêts à l'emploi : le même style partout. */
const PACK_KINDS = ['alerts', 'chat', 'goal', 'eventlist', 'scene', 'frame'];
export const PACKS = ['relais', 'bonbon', 'pixel', 'neon', 'bd', 'foret', 'soir', 'affiche', 'carnet'].map(id => ({ id, name: STYLES[id].name, desc: STYLES[id].desc, kinds: PACK_KINDS, layout: ['neon', 'bonbon', 'bd', 'soir'].includes(id) ? 'stack' : 'side' }));
export const packSettings = (pack, kind) => build({ kind, style: pack.id, set: kind === 'alerts' ? alert(pack.layout) : {} });

/** Réglages complets d'un élément, dans la langue de l'interface. */
export function build({ kind, style, set }, otherStyle) {
  const s = withDefaults(kind, {});
  const id = otherStyle || style;
  if (id && STYLES[id]) applyTheme(kind, s, id);
  return trDeep(over(s, set || {}));
}
