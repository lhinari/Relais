// Thèmes prêts à l'emploi. Chaque thème ne modifie que l'apparence, jamais les textes ni les médias.

const glow = c => `.title, .tw, .goal-title, .line { text-shadow: 0 0 6px ${c}, 0 0 22px ${c} !important; }`;

export const THEMES = {
  alerts: [
    { name: 'Relais', desc: 'Net et lisible', preview: { bg: '#1b1530', font: 'Segoe UI', color: '#fff', accent: '#a970ff', weight: 800 },
      apply: { style: { font: 'Segoe UI', weight: 800, color: '#ffffff', accent: '#a970ff', msgColor: '#e8e8ef', shadow: true, animIn: 'pop', animOut: 'fade', layout: 'stack' }, css: '' } },
    { name: 'Néon', desc: 'Lueur cyan', preview: { bg: '#05060f', font: 'Bahnschrift', color: '#fff', accent: '#00f0ff', weight: 700, glow: '#00f0ff' },
      apply: { style: { font: 'Bahnschrift', weight: 700, color: '#ffffff', accent: '#00f0ff', msgColor: '#bdf8ff', shadow: false, animIn: 'zoom', animOut: 'fade' }, css: glow('#00e5ff') } },
    { name: 'Minimal', desc: 'Discret et élégant', preview: { bg: '#2b2b2e', font: 'Segoe UI', color: '#fff', accent: '#ffd60a', weight: 600 },
      apply: { style: { font: 'Segoe UI', weight: 600, color: '#ffffff', accent: '#ffd60a', msgColor: '#d8d8dc', shadow: true, animIn: 'fade', animOut: 'fade' }, css: '' } },
    { name: 'Cartoon', desc: 'Contour épais, rebond', preview: { bg: '#3a86ff', font: 'Arial Black', color: '#fff', accent: '#ffcc00', weight: 900, stroke: true },
      apply: { style: { font: 'Arial Black', weight: 900, color: '#ffffff', accent: '#ffcc00', msgColor: '#ffffff', shadow: false, animIn: 'bounce', animOut: 'pop' },
        css: '.title, .msg { -webkit-text-stroke: 6px #161616; paint-order: stroke fill; }' } },
    { name: 'Élégant', desc: 'Serif doré', preview: { bg: '#1a1612', font: 'Georgia', color: '#f4efe6', accent: '#e9c46a', weight: 400 },
      apply: { style: { font: 'Georgia', weight: 400, color: '#f4efe6', accent: '#e9c46a', msgColor: '#d9d2c5', shadow: true, animIn: 'fade', animOut: 'fade' },
        css: '.title { letter-spacing: .02em; font-style: italic; }' } },
    { name: 'Carte', desc: 'Panneau en verre dépoli', preview: { bg: '#6b3b5e', font: 'Segoe UI', color: '#fff', accent: '#ff7ad9', weight: 700, card: true },
      apply: { style: { font: 'Segoe UI', weight: 700, color: '#ffffff', accent: '#ff7ad9', msgColor: '#f1f1f5', shadow: false, animIn: 'slide-up', animOut: 'slide-down', layout: 'side' },
        css: '.alert { background: rgba(16,16,22,.72); backdrop-filter: blur(14px); padding: 22px 30px; border-radius: 22px; box-shadow: 0 10px 40px rgba(0,0,0,.4); }' } },
  ],
  chat: [
    { name: 'Bulles', desc: 'Fond sombre arrondi', preview: { bg: '#3d405b', font: 'Segoe UI', color: '#fff', accent: '#ff7ad9', bubble: 'rgba(14,14,20,.55)' },
      apply: { bubble: true, bubbleColor: '#0e0e14', bubbleOpacity: 55, color: '#ffffff', radius: 12, shadow: true, font: 'Segoe UI', css: '' } },
    { name: 'Transparent', desc: 'Juste le texte', preview: { bg: '#264653', font: 'Segoe UI', color: '#fff', accent: '#ffd166' },
      apply: { bubble: false, color: '#ffffff', shadow: true, font: 'Segoe UI', css: '' } },
    { name: 'Cartes claires', desc: 'Blanc, façon messagerie', preview: { bg: '#8d99ae', font: 'Segoe UI', color: '#1d1d1f', accent: '#7c5cff', bubble: 'rgba(255,255,255,.94)' },
      apply: { bubble: true, bubbleColor: '#ffffff', bubbleOpacity: 94, color: '#1d1d1f', radius: 16, shadow: false, font: 'Segoe UI', css: '.line { box-shadow: 0 4px 14px rgba(0,0,0,.15); }' } },
    { name: 'Néon', desc: 'Bordure lumineuse', preview: { bg: '#05060f', font: 'Bahnschrift', color: '#fff', accent: '#9b82ff', bubble: 'rgba(11,11,24,.75)', border: '#7c5cff' },
      apply: { bubble: true, bubbleColor: '#0b0b18', bubbleOpacity: 75, color: '#ffffff', radius: 10, shadow: false, font: 'Bahnschrift', css: '.line { border: 1px solid #7c5cff; box-shadow: 0 0 14px rgba(124,92,255,.55); }' } },
    { name: 'Compact', desc: 'Petit, sans fond', preview: { bg: '#2a2a2e', font: 'Segoe UI', color: '#eee', accent: '#64d2ff', small: true },
      apply: { bubble: false, size: 18, color: '#eeeeee', shadow: true, anim: 'fade', font: 'Segoe UI', css: '' } },
  ],
  text: [
    { name: 'Simple', desc: 'Texte avec ombre', preview: { bg: '#3a3a52', font: 'Segoe UI', color: '#fff', accent: '#a970ff', weight: 800 },
      apply: { style: { bg: false, shadow: true, color: '#ffffff', accent: '#a970ff', font: 'Segoe UI' }, css: '' } },
    { name: 'Pastille', desc: 'Fond sombre arrondi', preview: { bg: '#5c677d', font: 'Segoe UI', color: '#fff', accent: '#ffd60a', weight: 700, pill: 'rgba(14,14,20,.7)' },
      apply: { style: { bg: true, bgColor: '#0e0e14', bgOpacity: 70, radius: 99, padding: 14, shadow: false, color: '#ffffff', accent: '#ffd60a' }, css: '' } },
    { name: 'Carte claire', desc: 'Blanc, ombre douce', preview: { bg: '#9a8c98', font: 'Segoe UI', color: '#1d1d1f', accent: '#7c5cff', weight: 700, pill: 'rgba(255,255,255,.94)' },
      apply: { style: { bg: true, bgColor: '#ffffff', bgOpacity: 94, radius: 16, padding: 14, shadow: false, color: '#1d1d1f', accent: '#7c5cff' }, css: '.tw { box-shadow: 0 6px 20px rgba(0,0,0,.18); }' } },
    { name: 'Néon', desc: 'Lueur cyan', preview: { bg: '#05060f', font: 'Bahnschrift', color: '#fff', accent: '#00f0ff', weight: 700, glow: '#00f0ff' },
      apply: { style: { bg: false, shadow: false, color: '#ffffff', accent: '#00f0ff', font: 'Bahnschrift' }, css: glow('#00e5ff') } },
    { name: 'Rétro', desc: 'Terminal vert', preview: { bg: '#0b140b', font: 'Consolas', color: '#7cff6b', accent: '#c8ff6b', weight: 700, glow: '#3cff3c' },
      apply: { style: { bg: false, shadow: false, color: '#7cff6b', accent: '#c8ff6b', font: 'Consolas' }, css: glow('rgba(60,255,60,.7)') } },
  ],
  goalBars: [
    { name: 'Violet', colors: ['#a970ff', '#ff7ad9'] },
    { name: 'Menthe', colors: ['#30d158', '#64d2ff'] },
    { name: 'Feu', colors: ['#ff9f0a', '#ff375f'] },
    { name: 'Or', colors: ['#ffd60a', '#ff9f0a'] },
    { name: 'Glace', colors: ['#64d2ff', '#5e5ce6'] },
  ],
};

export function themesFor(kind) {
  if (kind === 'alerts') return THEMES.alerts;
  if (kind === 'chat') return THEMES.chat;
  return THEMES.text;
}

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

/** Applique un thème par-dessus les réglages actuels (fusion en profondeur). */
export function applyTheme(settings, theme) {
  const walk = (dst, src) => {
    for (const [k, v] of Object.entries(src)) {
      if (isObj(v) && isObj(dst[k])) walk(dst[k], v);
      else dst[k] = structuredClone(v);
    }
  };
  walk(settings, theme.apply);
}
