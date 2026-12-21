// Démonstration animée d'un widget : bibliothèque et choix du thème.
// Les réglages arrivent dans l'adresse (#…), les événements sont inventés. Rien n'est enregistré.
import { withDefaults } from './defaults.js';

const kind = document.body.dataset.kind;
const NAMES = ['Lina', 'PixelFox', 'Moonlight', 'Kiwi_42', 'NeoCat', 'Brioche', 'Tartiflette', 'Nari', 'Sunny', 'Mochi'];
const pick = a => a[Math.floor(Math.random() * a.length)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const T = { fr: { chat: ['Coucou tout le monde !', 'GG pour la partie', 'Trop bien ce live 💜', 'hahaha 😂', 'Le dessin est magnifique ✨', 'On y croit 🔥'], msg: 'Trop bien ce live !', reward: 'Hydrate-toi' },
  en: { chat: ['Hi everyone!', 'GG for that game', 'Love this stream 💜', 'hahaha 😂', 'That drawing is gorgeous ✨', 'You got this 🔥'], msg: 'Love this stream!', reward: 'Stay hydrated' } };

let data = {};
const read = () => { try { data = JSON.parse(decodeURIComponent(location.hash.slice(1))) || {}; } catch { data = {}; } };
/** Une démo ne fait jamais de bruit. */
const mute = o => { for (const k in o) if (k === 'sound') o[k] = ''; else if (o[k] && typeof o[k] === 'object') mute(o[k]); return o; };
const L = () => T[data.lang] || T.fr;

const crowd = NAMES.map((name, i) => ({
  name, color: null, role: i === 7 ? 'mod' : '', messages: 90 - i * 9, follow: i % 3 === 0, sub: i % 2 === 0,
  gifts: i === 1 ? 10 : i === 4 ? 5 : 0, bits: i === 2 ? 1500 : i === 5 ? 300 : 0, tips: 0, raid: i === 3 ? 42 : 0,
}));
export const people = () => crowd.map(p => ({ ...p }));

let n = 0;
function event(k) {
  const user = NAMES[n % NAMES.length];
  return { id: 'd' + n, kind: k, platform: 'twitch', user, recipient: NAMES[(n + 3) % NAMES.length], months: 12, tier: '1', reward: L().reward, currency: 'EUR',
    amount: { giftbomb: 5, cheer: 500, raid: 42, tip: 10, resub: 12 }[k], message: ['resub', 'cheer', 'tip'].includes(k) ? L().msg : undefined };
}
const say = () => ({ id: 'c' + n, kind: 'chat', platform: 'twitch', user: NAMES[n % NAMES.length], login: NAMES[n % NAMES.length].toLowerCase(), msgId: 'm' + n, text: L().chat[n % L().chat.length] });

/** Ce que chaque type montre : cadence (ms) et action. */
const SHOW = {
  alerts: [4200, a => a.onEvent(event(['follow', 'sub', 'giftbomb', 'cheer', 'raid'][n % 5]))],
  chat: [1500, a => a.onEvent(say())],
  welcome: [2300, a => a.onEvent(say())],
  emotes: [900, a => a.onEvent({ ...say(), text: pick(['💜', '🔥 🔥', '😂', '✨', '🎉 💖', '🦊']) })],
  leaderboard: [1800, a => { const p = pick(crowd.slice(0, 7)); p.messages += 24; p.bits += 200; p.gifts += 2; a.onState({}); }],
  frame: [5000, a => a.onEvent(event('follow'))],
  ambience: [6000, a => a.onEvent(event('sub'))],
};

export function run(api) {
  const st = { now: Date.now(), recent: [], latest: {}, session: { follows: 12, subs: 5, gifts: 10, bits: 1800, raids: 1, redeems: 7 }, topCheer: { user: 'Moonlight', amount: 1500 },
    goals: {}, counters: {}, timers: {}, giveaways: {}, polls: {}, wheels: {}, bosses: {}, liveSince: Date.now() - 5025000 };
  const cfg = () => withDefaults(kind, data.settings);
  const push = () => { st.now = Date.now(); api.onState?.(structuredClone(st)); };
  const settings = () => { read(); api.onSettings({ id: 'demo', kind, settings: mute(kind === 'credits' ? { ...cfg(), speed: 170 } : cfg()) }); };
  settings();
  addEventListener('hashchange', settings);

  for (n = 5; n >= 0; n--) st.recent.push(event(['follow', 'cheer', 'sub', 'raid', 'giftbomb', 'resub'][n]));
  n = 0;
  for (const k of ['follow', 'sub', 'cheer', 'raid']) st.latest[k] = event(k);
  st.latest.anysub = st.latest.sub;
  const s = cfg(), target = Number(s.target) || 100;
  st.goals.demo = Math.round(target * .62);
  st.counters.demo = 42;
  st.timers.demo = { running: true, endsAt: Date.now() + 754000, remaining: 0 };
  st.polls.demo = { open: true, endsAt: Date.now() + 47000, votes: [14, 23, 8] };
  st.giveaways.demo = { open: true, count: 38, seq: 0, winner: null, entries: NAMES.map(name => ({ name })) };
  st.bosses.demo = { hp: 640, max: 1000, level: 3, hits: 0, damage: 0 };
  st.wheels.demo = { index: 0, seq: 0, user: 'Lina' };
  push();

  const loop = (ms, fn, first = 500) => { setTimeout(function go() { fn(); n++; if (!calm) setTimeout(go, ms); }, first); };
  const live = SHOW[kind];
  n = 0;
  if (live) {
    if (kind === 'chat') for (; n < 5; n++) api.onEvent(say());
    loop(live[0], () => live[1](api));
  }
  switch (kind) {
    case 'eventlist': loop(3200, () => { st.recent.unshift({ ...event(['follow', 'sub', 'cheer', 'raid'][n % 4]), id: 'x' + n }); st.recent.length = 6; push(); }, 2500); break;
    case 'label': loop(4000, () => { for (const k in st.latest) st.latest[k] = event(k === 'anysub' ? 'sub' : k); push(); }, 3000); break;
    case 'goal': loop(2600, () => { st.goals.demo = st.goals.demo >= target ? Math.round(target * .3) : Math.min(target, st.goals.demo + Math.ceil(target * .08)); push(); }, 1500); break;
    case 'counter': loop(2400, () => { st.counters.demo++; push(); }, 1500); break;
    case 'poll': loop(1300, () => { st.polls.demo.votes[pick([0, 1, 1, 2])] += 2; if (st.polls.demo.endsAt < Date.now()) st.polls.demo.endsAt = Date.now() + 60000; push(); }); break;
    case 'giveaway': loop(11000, () => { const g = st.giveaways.demo; g.winner = { name: pick(NAMES) }; g.seq++; push(); setTimeout(() => { g.winner = null; push(); }, 8500); }, 1500); break;
    case 'wheel': loop(12500, () => { st.wheels.demo = { index: Math.floor(Math.random() * Math.max(1, String(s.options).split('\n').filter(x => x.trim()).length)), seq: st.wheels.demo.seq + 1, user: pick(NAMES) }; push(); }, 900); break;
    case 'boss': loop(1900, () => {
      const b = st.bosses.demo, d = pick([10, 90, 250]);
      b.hits++; b.damage = d; b.by = pick(NAMES); b.hp -= d;
      if (b.hp <= 0) { b.level = b.level % 9 + 1; if (b.level === 1) b.level = 2; b.hp = b.max; b.killer = b.by; }
      push();
    }); break;
  }
}
