// Réglages par défaut des widgets, partagés entre l'éditeur et les widgets.

export const ALERT_KINDS = {
  follow: { kicker: 'Nouveau follow', label: 'Follow',              text: '{user} vient de follow !',                 amount: null },
  sub: { kicker: 'Nouvel abonné', label: 'Abonnement',          text: '{user} vient de s\'abonner !',             amount: null },
  resub: { kicker: 'Réabonnement', label: 'Réabonnement',        text: '{user} est abonné depuis {months} mois !', amount: 'mois' },
  giftsub: { kicker: 'Sub offert', label: 'Sub offert',          text: '{user} offre un sub à {recipient} !',      amount: null },
  giftbomb: { kicker: 'Pluie de subs', label: 'Subs offerts en masse', text: '{user} offre {amount} subs !',           amount: 'subs' },
  cheer: { kicker: 'Bits', label: 'Bits',                text: '{user} envoie {amount} bits !',            amount: 'bits' },
  raid: { kicker: 'Raid', label: 'Raid',                text: '{user} raid avec {amount} viewers !',      amount: 'viewers' },
  redeem: { kicker: 'Points de chaîne', label: 'Points de chaîne',    text: '{user} a utilisé « {reward} »',            amount: null },
  tip: { kicker: 'Don', label: 'Don',                 text: '{user} fait un don de {amount} {currency} !', amount: '€' },
  hypestart: { kicker: 'Train de la hype', label: 'Train : départ', text: 'Un train de la hype démarre !', amount: null },
  hypelevel: { kicker: 'Train de la hype', label: 'Train : niveau', text: 'Train de la hype niveau {level} !', amount: 'niveaux' },
  hypeend: { kicker: 'Train de la hype', label: 'Train : arrivée', text: 'Le train s\'arrête au niveau {level} !', amount: 'niveaux' },
};

export const isHype = kind => kind.startsWith('hype');

function alertKind(kind) {
  return {
    enabled: kind !== 'redeem',
    text: ALERT_KINDS[kind].text,
    showMessage: true,
    kicker: ALERT_KINDS[kind].kicker,
    image: '',
    sound: '',
    volume: 70,
    duration: 6,
    textDelay: 0,
    textDuration: 0,
    ownPos: false,
    textX: 0,
    textY: 0,
    textWidth: 0,
    variants: [],
    onlyListed: false,
  };
}

/** Style de texte commun aux widgets simples. */
export const textStyle = (over = {}) => ({
  font: 'Segoe UI', size: 36, weight: 800, color: '#ffffff', accent: '#a970ff',
  accent2: '#ff7ad9', align: 'center', shadow: true, bg: false, bgColor: '#0e0e14', bgOpacity: 60, radius: 14, padding: 14,
  ...over,
});

export const DEFAULTS = {
  alerts: {
    style: {
      layout: 'stack',
      overPos: 'center',
      textX: 0,
      textY: 0,
      textWidth: 0,
      font: 'Segoe UI',
      size: 44,
      weight: 800,
      color: '#ffffff',
      accent: '#a970ff',
      accent2: '#ff7ad9',
      icon: false,
      kicker: false,
      fx: 'none',
      card: false,
      cardColor: '#0e0e14',
      cardOpacity: 85,
      cardRadius: 22,
      msgSize: 26,
      msgColor: '#e8e8ef',
      imageSize: 280,
      shadow: true,
      animIn: 'pop',
      animOut: 'fade',
      speed: 0.6,
      gap: 2,
    },
    kinds: Object.fromEntries(Object.keys(ALERT_KINDS).map(k => [k, alertKind(k)])),
    css: '',
  },
  chat: {
    font: 'Segoe UI',
    size: 22,
    color: '#ffffff',
    nameWeight: 800,
    showBadges: true,
    bubble: true,
    bubbleColor: '#0e0e14',
    bubbleOpacity: 55,
    radius: 12,
    shadow: true,
    anim: 'slide-left',
    maxMessages: 30,
    hideAfter: 0,
    ignore: 'Nightbot, StreamElements, Streamer.bot',
    hideCommands: true,
    hideShared: false,
    css: '',
  },
  goal: {
    title: 'Objectif de follows',
    source: 'follows',
    target: 100,
    format: '{current} / {target}',
    barColor: '#a970ff',
    barColor2: '#ff7ad9',
    trackColor: '#ffffff',
    trackOpacity: 18,
    height: 34,
    barRadius: 99,
    shape: 'bar',
    style: textStyle({ size: 24, align: 'left' }),
    css: '',
  },
  eventlist: {
    kinds: { follow: true, sub: true, resub: true, giftsub: true, giftbomb: true, cheer: true, raid: true, redeem: false, tip: true },
    texts: {
      follow: '{user}', sub: '{user} · abonné', resub: '{user} · {months} mois', giftsub: '{user} → {recipient}',
      giftbomb: '{user} · {amount} subs offerts', cheer: '{user} · {amount} bits', raid: '{user} · raid de {amount}', redeem: '{user} · {reward}',
      tip: '{user} · {amount} {currency}',
    },
    max: 5,
    direction: 'column',
    showIcons: true,
    anim: 'slide-left',
    style: textStyle({ size: 22, align: 'left', bg: true, bgOpacity: 55, padding: 10, radius: 12 }),
    css: '',
  },
  label: {
    source: 'latest_follow',
    template: 'Dernier follow : {user}',
    empty: '—',
    style: textStyle({ size: 28 }),
    css: '',
  },
  counter: {
    template: 'Compteur : {count}',
    step: 1,
    style: textStyle({ size: 48 }),
    css: '',
  },
  timer: {
    minutes: 10,
    template: '{time}',
    endText: 'Terminé !',
    subathon: false,
    perSub: 60,
    perBits: 30,
    perFollow: 0,
    perRaid: 0,
    perTip: 0,
    style: textStyle({ size: 72, weight: 900 }),
    css: '',
  },
};

const BOTS = 'Nightbot, StreamElements, Streamlabs, Streamer.bot, Moobot, Fossabot, Wizebot, Sery_Bot';

Object.assign(DEFAULTS, {
  credits: {
    title: 'Merci d\'avoir été là !',
    footer: 'À très vite sur le prochain live',
    sections: { raids: true, follows: true, subs: true, gifts: true, bits: true, tips: true, mods: true, chatters: true },
    titles: { raids: 'Raids', follows: 'Nouveaux follows', subs: 'Abonnés', gifts: 'Subs offerts', bits: 'Bits', tips: 'Dons', mods: 'Modération', chatters: 'Dans le chat' },
    extra: '',
    speed: 70,
    loop: true,
    ignore: BOTS,
    style: textStyle({ font: 'Outfit', size: 34, weight: 600 }),
    css: '',
  },
  leaderboard: {
    title: 'Top du chat',
    metric: 'messages',
    max: 5,
    showBars: true,
    ignore: BOTS,
    empty: 'Le classement arrive…',
    style: textStyle({ font: 'Outfit', size: 24, weight: 700, align: 'left', bg: true, bgOpacity: 72, radius: 20, padding: 20 }),
    css: '',
  },
  giveaway: {
    title: 'Giveaway',
    prize: 'Une clé de jeu à gagner',
    keyword: '!join',
    howto: 'Tape {keyword} dans le chat',
    countText: '{count} participants',
    closedText: 'Inscriptions terminées',
    winText: 'Bravo {user} !',
    hideIdle: false,
    style: textStyle({ font: 'Outfit', size: 30, weight: 700, bg: true, bgOpacity: 78, radius: 24, padding: 26 }),
    css: '',
  },
  poll: {
    question: 'On joue à quoi ?',
    options: 'Jeu de plateforme\nJeu d\'horreur\nJeu de gestion',
    seconds: 60,
    howto: 'Vote avec 1, 2, 3… dans le chat',
    votesText: '{count} votes',
    hideIdle: false,
    style: textStyle({ font: 'Outfit', size: 26, weight: 700, align: 'left', bg: true, bgOpacity: 78, radius: 22, padding: 24 }),
    css: '',
  },
  wheel: {
    options: 'Chanson\nPompes\nDessin\nAccent bizarre\nVerre d\'eau\nRien du tout',
    colors: '#a970ff, #ff7ad9, #ff9f0a, #30d158, #64d2ff, #5e5ce6',
    reward: '',
    duration: 6,
    hold: 6,
    hideIdle: false,
    confetti: true,
    resultText: '{result}',
    style: textStyle({ font: 'Outfit', size: 40, weight: 800 }),
    css: '',
  },
  boss: {
    name: 'Gloupi',
    image: '',
    hp: 1000,
    growth: 25,
    perSub: 250,
    perBit: 1,
    perFollow: 10,
    perTip: 100,
    levelText: 'Niv. {level}',
    winText: '{user} a vaincu {boss} !',
    style: textStyle({ font: 'Outfit', size: 28, weight: 800, accent: '#ff375f', accent2: '#ff9f0a' }),
    css: '',
  },
  emotes: { mode: 'rain', size: 64, max: 80, duration: 6, emoji: true, perMessage: 5, css: '' },
  ticker: {
    items: 'Dernier follow : {follow}\nDernier sub : {sub}\nTop bits : {top}\nMerci d\'être là !',
    separator: '✦',
    speed: 90,
    style: textStyle({ font: 'Outfit', size: 26, weight: 600, bg: true, bgOpacity: 80, radius: 0, padding: 12 }),
    css: '',
  },
  clock: {
    mode: 'time',
    template: '{time}',
    seconds: false,
    hour12: false,
    offline: 'Hors ligne',
    style: textStyle({ font: 'Outfit', size: 56, weight: 700 }),
    css: '',
  },
  socials: {
    items: [{ brand: 'twitch', text: 'tachaine' }, { brand: 'discord', text: 'discord.gg/tonserveur' }, { brand: 'tiktok', text: '@toncompte' }],
    mode: 'rotate',
    every: 6,
    brandColors: true,
    style: textStyle({ font: 'Outfit', size: 28, weight: 700, align: 'left', bg: true, bgOpacity: 80, radius: 99, padding: 10 }),
    css: '',
  },
  welcome: {
    text: 'Bienvenue {user} !',
    duration: 5,
    max: 3,
    sound: '',
    volume: 40,
    ignore: BOTS,
    anim: 'slide-left',
    style: textStyle({ font: 'Outfit', size: 26, weight: 700, align: 'left', bg: true, bgOpacity: 78, radius: 99, padding: 14 }),
    css: '',
  },
  ambience: { type: 'snow', density: 90, speed: 1, size: 1, opacity: 85, ownColors: false, color1: '#ffffff', color2: '#a970ff', color3: '#ff7ad9', bursts: true, css: '' },
  scene: {
    title: 'Le live commence bientôt',
    subtitle: 'Installe-toi, prends un verre',
    countdown: true,
    minutes: 5,
    endText: 'C\'est parti !',
    background: 'aurora',
    image: '',
    color1: '#1a1033', color2: '#7c3aed', color3: '#ec4899',
    particles: 'stars',
    style: textStyle({ font: 'Outfit', size: 92, weight: 800 }),
    css: '',
  },
  frame: {
    look: 'gradient',
    thickness: 8,
    radius: 32,
    inset: 14,
    speed: 6,
    label: '',
    labelPos: 'bottom-left',
    react: true,
    style: textStyle({ font: 'Outfit', size: 28, weight: 700, bg: true, bgOpacity: 85, radius: 99, padding: 10 }),
    css: '',
  },
});

// Widget « Personnalisé » : code HTML/CSS/JS au format StreamElements.
const CUSTOM_FIELDS = {
  textColor: { type: 'colorpicker', label: 'Couleur du texte', value: '#ffffff' },
  accentColor: { type: 'colorpicker', label: 'Couleur du pseudo', value: '#a970ff' },
  fontSize: { type: 'slider', label: 'Taille du texte', value: 56, min: 16, max: 140, step: 1 },
  fontName: { type: 'googleFont', label: 'Police', value: 'Poppins' },
  showFor: { type: 'number', label: 'Durée d\'affichage (s)', value: 5, min: 1, max: 60, step: 1 },
  testFollow: { type: 'button', label: 'Tester un follow', value: 'follow' },
};

DEFAULTS.custom = {
  html: '<div id="box">\n  <span id="who"></span> <span id="what"></span>\n</div>',
  css: `body { margin: 0; overflow: hidden; }

#box {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center; gap: .3em;
  font-family: '{{fontName}}', 'Segoe UI', sans-serif;
  font-size: {{fontSize}}px; font-weight: 800;
  color: {{textColor}};
  text-shadow: 0 2px 8px rgba(0, 0, 0, .6);
  opacity: 0; transform: scale(.8);
  transition: opacity .4s, transform .4s cubic-bezier(.3, 1.6, .5, 1);
}
#box.on { opacity: 1; transform: none; }
#who { color: {{accentColor}}; }`,
  js: `// Même environnement que les widgets personnalisés StreamElements :
// onWidgetLoad, onEventReceived, onSessionUpdate et SE_API.
let fields = {};
let hideTimer;

const TEXTS = {
  'follower-latest': 'vient de follow !',
  'subscriber-latest': "s'abonne !",
  'cheer-latest': 'envoie des bits !',
  'tip-latest': 'fait un don !',
  'raid-latest': 'arrive en raid !',
};

function show(who, what) {
  document.getElementById('who').textContent = who;
  document.getElementById('what').textContent = what;
  const box = document.getElementById('box');
  box.classList.add('on');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => box.classList.remove('on'), fields.showFor * 1000);
}

window.addEventListener('onWidgetLoad', (obj) => {
  fields = obj.detail.fieldData;
});

window.addEventListener('onEventReceived', (obj) => {
  const listener = obj.detail.listener;
  const event = obj.detail.event;
  if (listener === 'widget-button' && event.field === 'testFollow') return show('Lina', TEXTS['follower-latest']);
  if (TEXTS[listener]) show(event.name, TEXTS[listener]);
});
`,
  fields: JSON.stringify(CUSTOM_FIELDS, null, 2),
  data: {},
};

export const LABEL_SOURCES = {
  latest_follow: 'Dernier follow', latest_anysub: 'Dernier abonné (tous types)', latest_sub: 'Dernier nouvel abonné',
  latest_resub: 'Dernier réabonnement', latest_giftbomb: 'Dernier don de subs', latest_cheer: 'Derniers bits',
  top_cheer: 'Plus gros don de bits (session)', latest_raid: 'Dernier raid', latest_redeem: 'Dernier point de chaîne', latest_tip: 'Dernier don',
  session_follows: 'Follows de la session', session_subs: 'Subs de la session', session_bits: 'Bits de la session',
  session_gifts: 'Subs offerts de la session', session_raids: 'Raids de la session', session_tips: 'Dons de la session',
};

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

export function merge(def, val) {
  if (!isObj(def)) return val === undefined ? def : val;
  const out = {};
  for (const k of Object.keys(def)) out[k] = merge(def[k], isObj(val) ? val[k] : undefined);
  if (isObj(val)) for (const k of Object.keys(val)) if (!(k in out)) out[k] = val[k];
  return out;
}

export function withDefaults(kind, settings) {
  return merge(structuredClone(DEFAULTS[kind] || {}), settings || {});
}
