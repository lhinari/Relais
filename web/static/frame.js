import { boot, fill, setCss, applyTextStyle, replay } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'camframe';
root.innerHTML = '<div class="edge"></div><div class="tw tag"></div>';
const edge = root.firstChild, tag = root.lastChild;
const LOUD = ['follow', 'sub', 'resub', 'giftsub', 'giftbomb', 'cheer', 'raid', 'tip', 'hypestart', 'hypelevel'];
let cfg = null;

boot({
  onSettings(w) {
    cfg = withDefaults('frame', w.settings);
    applyTextStyle(cfg.style);
    const r = root.style;
    r.setProperty('--th', cfg.thickness + 'px');
    r.setProperty('--fr', cfg.radius + 'px');
    r.setProperty('--in', cfg.inset + 'px');
    r.setProperty('--sp', (Number(cfg.speed) || 1) + 's');
    root.dataset.look = cfg.look;
    root.dataset.pos = cfg.labelPos;
    root.classList.toggle('still', !Number(cfg.speed));
    tag.innerHTML = fill(cfg.label, {});
    tag.hidden = !cfg.label;
    setCss('custom-css', cfg.css);
  },
  onEvent(ev) {
    if (cfg?.react && LOUD.includes(ev.kind) && !ev.fromBomb) replay(edge, 'flash');
  },
});
