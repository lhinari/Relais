// Réglages par défaut des widgets, partagés entre l'éditeur et les widgets.

export const ALERT_KINDS = {
  follow:   { label: 'Follow',              text: '{user} vient de follow !',                 amount: null },
  sub:      { label: 'Abonnement',          text: '{user} vient de s\'abonner !',             amount: null },
  resub:    { label: 'Réabonnement',        text: '{user} est abonné depuis {months} mois !', amount: 'mois' },
  giftsub:  { label: 'Sub offert',          text: '{user} offre un sub à {recipient} !',      amount: null },
  giftbomb: { label: 'Subs offerts en masse', text: '{user} offre {amount} subs !',           amount: 'subs' },
  cheer:    { label: 'Bits',                text: '{user} envoie {amount} bits !',            amount: 'bits' },
  raid:     { label: 'Raid',                text: '{user} raid avec {amount} viewers !',      amount: 'viewers' },
  redeem:   { label: 'Points de chaîne',    text: '{user} a utilisé « {reward} »',            amount: null },
  tip:      { label: 'Don',                 text: '{user} fait un don de {amount} {currency} !', amount: '€' },
};

function alertKind(kind) {
  return {
    enabled: kind !== 'redeem',
    text: ALERT_KINDS[kind].text,
    showMessage: true,
    image: '',
    sound: '',
    volume: 70,
    duration: 6,
    textDelay: 0,
    textDuration: 0,
    variants: [],
    onlyListed: false,
  };
}

/** Style de texte commun aux widgets simples. */
export const textStyle = (over = {}) => ({
  font: 'Segoe UI', size: 36, weight: 800, color: '#ffffff', accent: '#a970ff',
  align: 'center', shadow: true, bg: false, bgColor: '#0e0e14', bgOpacity: 60, radius: 14, padding: 14,
  ...over,
});

export const EVENT_ICONS = { follow: '♥', sub: '★', resub: '★', giftsub: '🎁', giftbomb: '🎁', cheer: '◆', raid: '⚑', redeem: '●', tip: '❤' };

export const DEFAULTS = {
  alerts: {
    style: {
      layout: 'stack',
      overPos: 'center',
      font: 'Segoe UI',
      size: 44,
      weight: 800,
      color: '#ffffff',
      accent: '#a970ff',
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
    style: textStyle({ size: 72, weight: 900 }),
    css: '',
  },
};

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
