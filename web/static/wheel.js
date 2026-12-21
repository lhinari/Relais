import { boot, esc, fill, setCss, applyTextStyle, toLines, replay } from './runtime.js';
import { withDefaults } from './defaults.js';
import { Fx } from './fx.js';

const root = document.getElementById('root');
root.className = 'wheel';
root.innerHTML = '<div class="disc"><svg viewBox="-104 -104 208 208"></svg><i class="pin"></i></div><div class="result"></div>';
const disc = root.querySelector('.disc'), svg = root.querySelector('svg'), result = root.querySelector('.result');
let cfg = null, id, seen = null, angle = 0, anim = null, fx, idle, opts = [], drawn = '';

const polar = (r, a) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;

/** Texte noir ou blanc selon la clarté de la case. */
function ink(hex) {
  const n = parseInt(hex.replace('#', ''), 16) || 0;
  return ((n >> 16) & 255) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11 > 165 ? '#1d1d1f' : '#ffffff';
}

function drawWheel() {
  opts = toLines(cfg.options);
  if (!opts.length) opts = ['?'];
  const cols = String(cfg.colors).split(/[,\n]/).map(c => c.trim()).filter(c => /^#[0-9a-f]{6}$/i.test(c));
  if (!cols.length) cols.push('#a970ff', '#ff7ad9');
  const n = opts.length, step = (Math.PI * 2) / n;
  const size = Math.max(4, Math.min(11, 78 / n + 2.5));
  svg.innerHTML = opts.map((o, i) => {
    // La dernière case ne reprend pas la couleur de la première, sa voisine.
    const c = cols[i === n - 1 && n > 1 && n % cols.length === 1 ? 1 % cols.length : i % cols.length];
    const a = i * step - step / 2, b = a + step, mid = i * (360 / n);
    const shape = n === 1 ? '<circle r="100"/>' : `<path d="M0 0L${polar(100, a)}A100 100 0 ${step > Math.PI ? 1 : 0} 1 ${polar(100, b)}Z"/>`;
    const label = o.length > 16 ? o.slice(0, 15) + '…' : o;
    const squeeze = label.length * size * .55 > 66 ? ' textLength="66" lengthAdjust="spacingAndGlyphs"' : '';
    return `<g fill="${c}" class="slice">${shape}</g><text fill="${ink(c)}" font-size="${size}" text-anchor="end" dominant-baseline="central" transform="rotate(${mid - 90}) translate(92 0)"${squeeze}>${esc(label)}</text>`;
  }).join('') + '<circle class="rim" r="100"/><circle class="hub" r="15"/><circle class="hub2" r="6"/>';
}

function spin(index, user) {
  const part = 360 / opts.length;
  // La case gagnante finit sous la flèche (en haut), avec un petit décalage naturel.
  const target = -index * part + (Math.random() - .5) * part * .6;
  const from = angle;
  angle = from + 360 * 6 + ((((target - from) % 360) + 360) % 360);
  clearTimeout(idle);
  root.classList.remove('hidden');
  result.classList.remove('show');
  if (anim) { anim.onfinish = null; anim.cancel(); }
  svg.style.transform = `rotate(${angle}deg)`;
  anim = svg.animate([{ transform: `rotate(${from}deg)` }, { transform: `rotate(${angle}deg)` }],
    { duration: Math.max(1, Number(cfg.duration) || 6) * 1000, easing: 'cubic-bezier(.12,.75,.12,1)' });
  anim.onfinish = () => {
    result.innerHTML = fill(cfg.resultText, { result: opts[index], user });
    result.classList.add('show');
    replay(disc, 'thump');
    if (cfg.confetti) { fx ||= new Fx(); fx.burst({ count: 130, colors: [cfg.style.accent, cfg.style.accent2, '#ffffff', '#ffd23f'] }); }
    idle = setTimeout(() => { result.classList.remove('show'); if (cfg.hideIdle) root.classList.add('hidden'); }, Math.max(1, Number(cfg.hold) || 6) * 1000);
  };
}

id = boot({
  onSettings(w) {
    cfg = withDefaults('wheel', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    const sig = cfg.options + '|' + cfg.colors;
    if (sig !== drawn) { drawn = sig; drawWheel(); }
    root.classList.toggle('hidden', !!cfg.hideIdle && anim?.playState !== 'running');
  },
  onState(s) {
    const r = s.wheels?.[id];
    const seq = r?.seq || 0;
    if (seen !== null && seq > seen && cfg) spin(Math.min(r.index, opts.length - 1), r.user);
    seen = seq;
  },
});
