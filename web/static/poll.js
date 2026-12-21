import { boot, esc, fill, setCss, applyTextStyle, toLines } from './runtime.js';
import { withDefaults } from './defaults.js';

const root = document.getElementById('root');
root.className = 'tw-root';
root.innerHTML = '<div class="panel poll"><header><h2></h2><span class="clock"></span></header><ul></ul><footer><span class="how"></span><span class="total"></span></footer></div>';
const box = root.firstChild;
const $ = s => box.querySelector(s);
let cfg = null, st = null, id, skew = 0, was = false;

const open = () => !!st?.open && !(st.endsAt && Date.now() + skew > st.endsAt);

function render() {
  if (!cfg) return;
  const opts = toLines(cfg.options), votes = opts.map((_, i) => st?.votes?.[i] || 0);
  const total = votes.reduce((a, b) => a + b, 0), best = Math.max(...votes, 0);
  const live = open(), done = !live && total > 0;
  root.classList.toggle('hidden', !!cfg.hideIdle && !live && !done);
  box.classList.toggle('done', done);
  $('h2').innerHTML = fill(cfg.question, {});
  const ul = $('ul');
  while (ul.children.length > opts.length) ul.lastChild.remove();
  opts.forEach((o, i) => {
    let li = ul.children[i];
    if (!li) { li = document.createElement('li'); li.innerHTML = '<i class="fillbar"></i><b></b><span class="opt"></span><span class="pct"></span>'; ul.append(li); }
    const pct = total ? Math.round((votes[i] / total) * 100) : 0;
    li.querySelector('b').textContent = i + 1;
    li.querySelector('.opt').innerHTML = esc(o);
    li.querySelector('.pct').textContent = pct + ' %';
    li.querySelector('.fillbar').style.width = pct + '%';
    li.classList.toggle('best', total > 0 && votes[i] === best);
  });
  $('.how').innerHTML = fill(cfg.howto, {});
  $('.how').hidden = done;
  $('.total').innerHTML = fill(cfg.votesText, { count: total });
}

function tick() {
  if (!cfg) return;
  const live = open(), left = live && st.endsAt ? Math.max(0, Math.ceil((st.endsAt - Date.now() - skew) / 1000)) : 0;
  $('.clock').textContent = left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : '';
  if (was && !live) render(); // le temps vient de s'écouler
  was = live;
}

id = boot({
  onSettings(w) {
    cfg = withDefaults('poll', w.settings);
    applyTextStyle(cfg.style);
    setCss('custom-css', cfg.css);
    render();
  },
  onState(s) {
    st = s.polls?.[id] || null;
    if (s.now) skew = s.now - Date.now();
    render();
    tick();
  },
});
setInterval(tick, 250);
