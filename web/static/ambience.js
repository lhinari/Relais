import { boot, setCss } from './runtime.js';
import { withDefaults } from './defaults.js';
import { Fx, MOODS } from './fx.js';

const fx = new Fx();
let cfg = null;
const colors = () => (cfg.ownColors ? [cfg.color1, cfg.color2, cfg.color3] : MOODS[cfg.type]?.colors);
const LOUD = ['follow', 'sub', 'resub', 'giftsub', 'giftbomb', 'cheer', 'raid', 'tip', 'hypestart', 'hypelevel'];

boot({
  onSettings(w) {
    cfg = withDefaults('ambience', w.settings);
    setCss('custom-css', cfg.css);
    fx.setMood({ type: cfg.type, count: Math.min(600, Number(cfg.density) || 0), speed: Number(cfg.speed) || 1, size: Number(cfg.size) || 1, opacity: cfg.opacity / 100, colors: colors() });
  },
  onEvent(ev) {
    if (!cfg?.bursts || !LOUD.includes(ev.kind) || ev.fromBomb) return;
    const s = MOODS[cfg.type]?.s;
    fx.burst({ x: .2 + Math.random() * .6, y: .45, count: 110, shapes: [!s || s === 'line' ? 'dot' : s], colors: colors() });
  },
});
