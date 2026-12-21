import { boot, setCss } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'emotes';
let cfg = null;
const EMOJI = /\p{Extended_Pictographic}(\u200d\p{Extended_Pictographic}|\ufe0f|[\u{1f3fb}-\u{1f3ff}])*/gu;
const rnd = (a, b) => a + Math.random() * (b - a);

function launch(make) {
  if (root.children.length >= Math.max(1, Number(cfg.max) || 80)) return;
  const el = make();
  const size = Number(cfg.size) * rnd(.7, 1.25), W = innerWidth, H = innerHeight;
  el.className = 'emo';
  el.style.height = el.style.fontSize = size + 'px';
  root.append(el);
  const ms = Math.max(1, Number(cfg.duration) || 6) * 1000 * rnd(.8, 1.2);
  const x = rnd(0, Math.max(0, W - size)), r = rnd(-40, 40);
  const t = (a, b, rot, s = 1) => `translate(${a}px, ${b}px) rotate(${rot}deg) scale(${s})`;
  let frames, easing = 'linear';
  switch (cfg.mode) {
    case 'float':
      frames = [0, .25, .5, .75, 1].map((k, i) => ({ transform: t(x + (i % 2 ? 1 : -1) * rnd(20, 60), H - k * (H + size), r * (i % 2 ? .4 : -.4)), opacity: k > .8 ? 0 : 1 }));
      break;
    case 'burst': {
      const a = rnd(0, Math.PI * 2), d = rnd(.25, .6) * Math.max(W, H), cx = W / 2 - size / 2, cy = H / 2 - size / 2;
      frames = [
        { transform: t(cx, cy, 0, .2), opacity: 0 },
        { transform: t(cx + Math.cos(a) * d * .3, cy + Math.sin(a) * d * .3, r), opacity: 1, offset: .15 },
        { transform: t(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * 4), opacity: 0 }];
      easing = 'cubic-bezier(.1,.8,.3,1)';
      break;
    }
    case 'jump':
      frames = [
        { transform: t(x, H, 0), easing: 'cubic-bezier(.2,.8,.4,1)' },
        { transform: t(x + rnd(-60, 60), H * rnd(.25, .65), r), easing: 'cubic-bezier(.6,0,.8,.3)' },
        { transform: t(x + rnd(-120, 120), H + size, r * 2) }];
      break;
    default:
      frames = [{ transform: t(x, -size * 1.5, 0) }, { transform: t(x + rnd(-80, 80), H + size, r * 5) }];
  }
  el.animate(frames, { duration: ms, easing, fill: 'both' }).onfinish = () => el.remove();
}

boot({
  onSettings(w) {
    cfg = withDefaults('emotes', w.settings);
    setCss('custom-css', cfg.css);
  },
  onEvent(ev) {
    if (!cfg || ev.kind !== 'chat') return;
    const makers = [];
    for (const p of ev.parts || []) if (p.t === 'emote') makers.push(() => { const i = new Image(); i.src = p.url; return i; });
    if (cfg.emoji) {
      const text = ev.parts?.length ? ev.parts.filter(p => p.t !== 'emote').map(p => p.v).join(' ') : ev.text || '';
      for (const m of text.match(EMOJI) || []) makers.push(() => { const s = document.createElement('span'); s.textContent = m; return s; });
    }
    if (!makers.length) return;
    // Un message d'une seule emote en lance plusieurs, dans la limite réglée.
    const total = Math.max(1, Number(cfg.perMessage) || 1);
    for (let i = 0; i < total; i++) setTimeout(() => launch(makers[i % makers.length]), i * 90);
  },
});
