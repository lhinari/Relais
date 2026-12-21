import { boot, esc, fill, setCss, applyTextStyle, replay } from './runtime.js';
import { withDefaults } from './defaults.js';
import { Fx } from './fx.js';

// Le monstre par défaut : une gelée qui prend les couleurs du widget.
const SLIME = `<svg class="slime" viewBox="0 0 200 170"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent2)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient></defs>
<ellipse cx="100" cy="158" rx="78" ry="9" fill="rgba(0,0,0,.25)"/><path d="M100 14c44 0 74 48 78 98 2 28-14 44-78 44s-80-16-78-44c4-50 34-98 78-98z" fill="url(#sg)"/>
<path d="M62 44c-16 14-24 34-26 52" stroke="#fff" stroke-opacity=".55" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="74" cy="32" r="5" fill="#fff" fill-opacity=".55"/>
<g class="eyes"><ellipse cx="74" cy="88" rx="11" ry="14" fill="#1d1230"/><ellipse cx="126" cy="88" rx="11" ry="14" fill="#1d1230"/><circle cx="78" cy="82" r="4.5" fill="#fff"/><circle cx="130" cy="82" r="4.5" fill="#fff"/></g>
<path d="M84 116q16 15 32 0" stroke="#1d1230" stroke-width="6" stroke-linecap="round" fill="none"/><ellipse cx="54" cy="110" rx="9" ry="6" fill="#fff" fill-opacity=".3"/><ellipse cx="146" cy="110" rx="9" ry="6" fill="#fff" fill-opacity=".3"/></svg>`;

const root = document.getElementById('root');
root.className = 'tw-root boss';
root.innerHTML = '<div class="panel arena"><div class="mob"></div><div class="plate"><b class="bname"></b><span class="lvl"></span></div><div class="hpbar"><i class="ghost"></i><i class="hp"></i><span></span></div><p class="news"></p></div>';
const $ = s => root.querySelector(s);
let cfg = null, id, st = null, seen = null, level = 1, fx, newsTimer, art = null;

const n = v => Math.max(0, Math.round(v)).toLocaleString();

function render() {
  if (!cfg) return;
  const full = Number(cfg.hp) || 1000;
  const b = st?.max ? st : { hp: full, max: full, level: 1 };
  $('.bname').innerHTML = esc(cfg.name);
  $('.lvl').innerHTML = fill(cfg.levelText, { level: b.level }, false);
  const pct = (b.hp / b.max) * 100 + '%';
  $('.hp').style.width = pct;
  $('.ghost').style.width = pct;
  $('.hpbar span').textContent = `${n(b.hp)} / ${n(b.max)}`;
  $('.arena').classList.toggle('low', b.hp / b.max < .25);
}

function news(html) {
  $('.news').innerHTML = html;
  replay($('.news'), 'show');
  clearTimeout(newsTimer);
  newsTimer = setTimeout(() => $('.news').classList.remove('show'), 4500);
}

function hit(b) {
  const d = document.createElement('span');
  d.className = 'dmg';
  d.textContent = '−' + n(b.damage);
  d.style.left = 30 + Math.random() * 40 + '%';
  $('.mob').append(d);
  setTimeout(() => d.remove(), 1200);
  replay($('.mob'), 'hurt');
}

id = boot({
  onSettings(w) {
    cfg = withDefaults('boss', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    if (art !== cfg.image) {
      art = cfg.image;
      const url = esc(art);
      $('.mob').innerHTML = !art ? SLIME : /\.(webm|mp4)(\?|$)/i.test(art) ? `<video src="${url}" autoplay loop muted></video>` : `<img src="${url}" alt="">`;
    }
    render();
  },
  onState(s) {
    st = s.bosses?.[id] || null;
    const hits = st?.hits || 0;
    if (cfg && seen !== null && hits > seen) {
      hit(st);
      if (st.level > level) {
        fx ||= new Fx();
        fx.burst({ count: 150, y: .4, shapes: ['star', 'dot', 'rect'], colors: [cfg.style.accent, cfg.style.accent2, '#ffffff', '#ffd23f'] });
        $('.mob').classList.remove('hurt');
        replay($('.mob'), 'reborn');
        news(fill(cfg.winText, { user: st.killer, boss: cfg.name }));
      }
    }
    seen = hits;
    level = st?.level || 1;
    render();
  },
});
