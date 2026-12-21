import { boot, fill, setCss, applyTextStyle, replay } from './runtime.js';
import { withDefaults } from './defaults.js';
import { Fx } from './fx.js';

const root = document.getElementById('root');
root.className = 'tw-root';
root.innerHTML = '<div class="panel give"><h2></h2><p class="prize"></p><div class="reel"><div class="name"></div></div><p class="how"></p><p class="count"></p></div>';
const box = root.firstChild;
const $ = s => box.querySelector(s);
let cfg = null, st = null, id, seen = null, rolling = 0, turn = 0, fx;

function render() {
  if (!cfg) return;
  const g = st || { open: false, entries: [], count: 0, winner: null };
  const idle = !g.open && !g.winner && !g.count;
  root.classList.toggle('hidden', !!cfg.hideIdle && idle);
  $('h2').innerHTML = fill(cfg.title, {});
  $('.prize').innerHTML = fill(cfg.prize, {});
  $('.prize').hidden = !cfg.prize;
  $('.count').innerHTML = fill(cfg.countText, { count: g.count || 0 });
  if (rolling) return;
  box.classList.toggle('won', !!g.winner);
  $('.how').innerHTML = g.open || idle ? fill(cfg.howto, { keyword: cfg.keyword }) : fill(cfg.closedText, {});
  $('.how').hidden = !!g.winner;
  if (g.winner) $('.name').innerHTML = fill(cfg.winText, { user: g.winner.name });
  else {
    const last = g.entries?.[0]?.name || '';
    if ($('.name').textContent !== last) { $('.name').textContent = last; if (last) replay($('.name'), 'tick'); }
  }
  $('.reel').hidden = !$('.name').textContent;
}

/** Fait défiler les pseudos de plus en plus lentement jusqu'au gagnant. */
function roll() {
  const winner = st.winner.name;
  const pool = [...new Set((st.entries || []).map(e => e.name))].filter(n => n !== winner);
  const mine = rolling = ++turn;
  const el = $('.name');
  box.classList.remove('won');
  $('.reel').hidden = false;
  $('.how').hidden = true;
  const steps = pool.length ? 30 : 1;
  let i = 0;
  const step = () => {
    if (mine !== rolling) return;
    if (i >= steps) {
      rolling = 0;
      render();
      if (!st?.winner) return;
      replay(el, 'win');
      fx ||= new Fx();
      fx.burst({ count: 160, power: 1.2, colors: [cfg.style.accent, cfg.style.accent2, '#ffffff', '#ffd23f'] });
      return;
    }
    el.textContent = pool.length ? pool[i % pool.length] : winner;
    replay(el, 'tick');
    i++;
    setTimeout(step, 50 + 330 * (i / steps) ** 3);
  };
  step();
}

id = boot({
  onSettings(w) {
    cfg = withDefaults('giveaway', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    render();
  },
  onState(s) {
    st = s.giveaways?.[id] || null;
    const seq = st?.seq || 0;
    const fresh = seen !== null && seq > seen && st?.winner;
    seen = seq;
    if (!st?.winner) rolling = 0; // remis à zéro pendant un tirage
    if (fresh && cfg) roll();
    render();
  },
});
