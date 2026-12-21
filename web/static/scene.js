import { boot, fill, setCss, applyTextStyle, onSourceActive } from './runtime.js';
import { withDefaults } from './defaults.js';
import { Fx } from './fx.js';

const root = document.getElementById('root');
root.className = 'scene';
root.innerHTML = '<div class="bgd"><i></i><i></i><i></i></div><div class="mid"><h1></h1><p></p><div class="cd"></div></div>';
const $ = s => root.querySelector(s);
const fx = new Fx(root);
let cfg = null, end = 0, minutes = null, mood = null;

function restart() { end = Date.now() + (Number(cfg?.minutes) || 0) * 60000; tick(); }

function tick() {
  if (!cfg) return;
  const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
  $('.cd').hidden = !cfg.countdown;
  const text = s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : cfg.endText;
  if ($('.cd').textContent !== text) $('.cd').textContent = text;
}

boot({
  onSettings(w) {
    cfg = withDefaults('scene', w.settings);
    applyTextStyle(cfg.style);
    for (const [k, v] of [['--c1', cfg.color1], ['--c2', cfg.color2], ['--c3', cfg.color3]]) root.style.setProperty(k, v);
    setCss('custom-css', cfg.css);
    root.dataset.bg = cfg.background;
    $('.bgd').style.backgroundImage = cfg.background === 'image' && cfg.image ? `url(${JSON.stringify(cfg.image)})` : '';
    $('h1').innerHTML = fill(cfg.title, {});
    $('p').innerHTML = fill(cfg.subtitle, {});
    if (mood !== cfg.particles) {
      mood = cfg.particles;
      fx.setMood(mood === 'none' ? null : { type: mood, count: 70, speed: .8, size: 1, opacity: .8 });
    }
    if (cfg.minutes !== minutes) { minutes = cfg.minutes; restart(); }
    tick();
  },
  onEvent(ev) { if (ev.kind === 'scene') restart(); },
});
setInterval(tick, 250);
onSourceActive(restart);
