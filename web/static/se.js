// Environnement compatible avec les widgets personnalisés StreamElements.
// Fournit onWidgetLoad, onEventReceived, onSessionUpdate et SE_API à partir des
// événements Relais (eux-mêmes reçus de Streamer.bot).
(() => {
  'use strict';
  const R = window.__RELAIS_SE__ || {};
  const fieldData = R.fieldData || {};
  let state = R.state || {};
  const kv = Object.assign({}, R.kv || {});
  const counterNames = R.counterNames || {};
  const channel = R.channel || { username: '' };
  const currency = { code: 'EUR', name: 'Euro', symbol: '€' };

  const fire = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));
  const iso = (ts) => new Date(ts || Date.now()).toISOString();
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TIER = { 1: '1000', 2: '2000', 3: '3000', Prime: 'prime' };

  // ---------- Événements Relais -> format StreamElements ----------

  const SE_TYPE = { follow: 'follower', sub: 'subscriber', resub: 'subscriber', giftsub: 'subscriber', giftbomb: 'subscriber', cheer: 'cheer', tip: 'tip', raid: 'raid' };

  function latest(ev) {
    const base = {
      type: SE_TYPE[ev.kind] || ev.kind,
      provider: ev.platform || 'twitch',
      name: ev.user || '',
      amount: ev.amount ?? 1,
      message: ev.message || '',
      createdAt: iso(ev.ts),
      isTest: !!ev.test,
      _id: ev.id,
    };
    switch (ev.kind) {
      case 'follow': return Object.assign(base, { amount: 1 });
      case 'sub':
      case 'resub':
        return Object.assign(base, { amount: ev.months || ev.amount || 1, tier: TIER[ev.tier] || '1000', gifted: false });
      case 'giftsub':
        return Object.assign(base, {
          name: ev.recipient || ev.user || '', sender: ev.user || '', amount: ev.months || 1, tier: TIER[ev.tier] || '1000',
          gifted: true, isCommunityGift: !!ev.fromBomb, playedAsCommunityGift: false,
        });
      case 'giftbomb':
        return Object.assign(base, { sender: ev.user || '', amount: ev.amount || 1, tier: TIER[ev.tier] || '1000', bulkGifted: true, gifted: true });
      case 'cheer': return Object.assign(base, { amount: ev.amount || 0 });
      case 'tip': return Object.assign(base, { amount: ev.amount || 0, currency: ev.currency || currency.code });
      case 'raid': return Object.assign(base, { amount: ev.amount || 0 });
    }
    return base;
  }

  // Les emotes Twitch existent en 1.0 / 2.0 / 3.0.
  const scaled = (url, s) => String(url).replace(/\/(1|2|3)\.0$/, `/${s}.0`);

  function chatMessage(ev) {
    const parts = ev.parts && ev.parts.length ? ev.parts : [{ t: 'text', v: ev.text || '' }];
    let text = '';
    let rendered = '';
    const emotes = [];
    for (const p of parts) {
      if (p.t === 'emote') {
        const name = p.alt || '';
        const id = (String(p.url).match(/emoticons\/v\d\/([^/]+)/) || [])[1] || name;
        emotes.push({
          type: 'twitch', name, id, gif: /animated/.test(p.url),
          urls: { 1: scaled(p.url, 1), 2: scaled(p.url, 2), 4: scaled(p.url, 3) },
          start: text.length, end: text.length + name.length - 1,
        });
        text += name;
        rendered += `<img src="${esc(scaled(p.url, 2))}" alt="${esc(name)}" class="emote">`;
      } else {
        text += p.v || '';
        rendered += esc(p.v || '');
      }
    }
    const badgeList = (ev.badges || []).map((b) => {
      const type = String(b.name || 'badge').toLowerCase();
      return { type, version: '1', url: b.url, description: b.name || type };
    });
    const has = (t) => badgeList.some((b) => b.type === t);
    const userId = ev.userId || ev.login || ev.user || '';
    const data = {
      time: ev.ts || Date.now(),
      tags: {
        badges: badgeList.map((b) => `${b.type}/${b.version}`).join(','),
        color: ev.color || '',
        'display-name': ev.user || '',
        emotes: emotes.map((e) => `${e.id}:${e.start}-${e.end}`).join('/'),
        flags: '',
        id: ev.msgId || ev.id,
        mod: has('moderator') ? '1' : '0',
        'room-id': '',
        subscriber: has('subscriber') || has('founder') ? '1' : '0',
        'tmi-sent-ts': String(ev.ts || Date.now()),
        turbo: '0',
        'user-id': userId,
        'user-type': has('moderator') ? 'mod' : '',
        vip: has('vip') ? '1' : undefined,
      },
      nick: ev.login || String(ev.user || '').toLowerCase(),
      userId,
      displayName: ev.user || '',
      displayColor: ev.color || '',
      badges: badgeList,
      channel: channel.username || '',
      text,
      isAction: !!ev.action,
      emotes,
      msgId: ev.msgId || ev.id,
    };
    return { service: ev.platform || 'twitch', data, renderedText: rendered, isTest: !!ev.test };
  }

  // ---------- Données de session (onWidgetLoad / onSessionUpdate) ----------

  function sessionData(st) {
    const s = st.session || {};
    const L = st.latest || {};
    const recent = st.recent || [];
    const empty = { name: '', amount: 0 };
    const pick = (ev) => (ev ? latest(ev) : Object.assign({}, empty));
    const cnt = (n) => ({ count: n || 0 });
    const amt = (n) => ({ amount: n || 0 });
    const recentOf = (kinds) => recent.filter((e) => kinds.includes(e.kind)).slice(0, 25).map(latest);
    const tops = (kind) => {
      const evs = recent.filter((e) => e.kind === kind);
      let donation = Object.assign({}, empty);
      const sums = {};
      for (const e of evs) {
        if ((e.amount || 0) > donation.amount) donation = { name: e.user, amount: e.amount || 0 };
        sums[e.user] = (sums[e.user] || 0) + (e.amount || 0);
      }
      let donator = Object.assign({}, empty);
      for (const [name, amount] of Object.entries(sums)) if (amount > donator.amount) donator = { name, amount };
      return { donation, donator };
    };
    const cheerTop = tops('cheer');
    if (st.topCheer) cheerTop.donation = { name: st.topCheer.user, amount: st.topCheer.amount || 0 };
    const tipTop = tops('tip');
    const anySub = L.anysub;
    const d = {
      'follower-latest': pick(L.follow),
      'follower-session': cnt(s.follows), 'follower-week': cnt(s.follows), 'follower-month': cnt(s.follows),
      'follower-total': cnt(s.follows), 'follower-goal': amt(0),
      'follower-recent': recentOf(['follow']),

      'subscriber-latest': pick(anySub && anySub.kind === 'giftbomb' ? null : anySub),
      'subscriber-new-latest': pick(L.sub),
      'subscriber-resub-latest': pick(L.resub),
      'subscriber-gifted-latest': L.giftbomb || L.giftsub
        ? { name: (L.giftbomb || L.giftsub).user, amount: (L.giftbomb || {}).amount || 1, tier: TIER[(L.giftbomb || L.giftsub).tier] || '1000' }
        : Object.assign({}, empty),
      'subscriber-alltime-gifter': L.giftbomb ? { name: L.giftbomb.user, amount: L.giftbomb.amount || 0 } : Object.assign({}, empty),
      'subscriber-session': cnt(s.subs), 'subscriber-week': cnt(s.subs), 'subscriber-month': cnt(s.subs),
      'subscriber-total': cnt(s.subs), 'subscriber-goal': amt(0), 'subscriber-points': amt(0),
      'subscriber-new-session': cnt(s.newsubs), 'subscriber-resub-session': cnt(s.resubs),
      'subscriber-gifted-session': cnt(s.gifts),
      'subscriber-recent': recentOf(['sub', 'resub', 'giftsub', 'giftbomb']),

      'cheer-latest': pick(L.cheer),
      'cheer-session': amt(s.bits), 'cheer-week': amt(s.bits), 'cheer-month': amt(s.bits), 'cheer-total': amt(s.bits),
      'cheer-count': cnt(s.cheers), 'cheer-goal': amt(0),
      'cheer-recent': recentOf(['cheer']),

      'tip-latest': pick(L.tip),
      'tip-session': amt(s.tips), 'tip-week': amt(s.tips), 'tip-month': amt(s.tips), 'tip-total': amt(s.tips),
      'tip-count': cnt(s.tipcount), 'tip-goal': amt(0),
      'tip-recent': recentOf(['tip']),

      'raid-latest': pick(L.raid),
      'raid-recent': recentOf(['raid']),
      'host-latest': Object.assign({}, empty),
      'host-recent': [],
      'merch-goal-items': amt(0), 'merch-goal-orders': amt(0), 'merch-goal-total': amt(0),
    };
    for (const p of ['session', 'weekly', 'monthly', 'alltime']) {
      d[`cheer-${p}-top-donation`] = cheerTop.donation;
      d[`cheer-${p}-top-donator`] = cheerTop.donator;
      d[`tip-${p}-top-donation`] = tipTop.donation;
      d[`tip-${p}-top-donator`] = tipTop.donator;
    }
    return d;
  }

  const recents = (st) => (st.recent || []).filter((e) => SE_TYPE[e.kind]).slice(0, 25).map(latest);

  function counterValues(st) {
    const out = {};
    for (const [id, name] of Object.entries(counterNames)) out[String(name).toLowerCase()] = { counter: name, value: (st.counters || {})[id] || 0 };
    return out;
  }

  // ---------- File d'attente (widgetDuration / resumeQueue) ----------

  const SKIPPABLE = ['bot:counter', 'event', 'event:test', 'event:skip', 'alertService:toggleSound', 'message', 'delete-message', 'delete-messages', 'kvstore:update', 'widget-button'];
  const queue = [];
  let holding = false;
  let holdTimer = null;

  function resume() {
    clearTimeout(holdTimer);
    holding = false;
    pump();
  }

  function pump() {
    if (holding || !queue.length) return;
    const detail = queue.shift();
    const dur = Number(fieldData.widgetDuration ?? R.duration ?? 0);
    if (dur > 0) {
      holding = true;
      holdTimer = setTimeout(resume, dur * 1000);
    }
    fire('onEventReceived', detail);
    if (!holding) pump();
  }

  function emit(listener, event) {
    const detail = { listener, event };
    if (SKIPPABLE.includes(listener)) fire('onEventReceived', detail);
    else {
      queue.push(detail);
      pump();
    }
  }

  // ---------- SE_API ----------

  const CHEER = /(^|\s)(cheer|biblethump|cheerwhal|corgo|uni|showlove|party|seemsgood|pride|kappa|frankerz|heyguys|dansgame|elegiggle|trihard|kreygasm|4head|swiftrage|notlikethis|failfish|vohiyo|pjsalt|mrdestructoid|bday|ripcheer|shamrock|bitboss|streamlabs|muxy|holidaycheer|goal|anon|charity)\d+(?=\s|$)/gi;

  let ws = null;
  const outbox = [];
  const send = (msg) => {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
    else outbox.push(msg);
  };
  window.SE_API = {
    store: {
      get: (key) => Promise.resolve(kv[key] !== undefined ? JSON.parse(JSON.stringify(kv[key])) : null),
      set: (key, value) => {
        kv[key] = value;
        send({ type: 'kv_set', key, value });
        return Promise.resolve();
      },
    },
    counters: {
      get: (name) => Promise.resolve(counterValues(state)[String(name).toLowerCase()] || { counter: name, value: 0 }),
    },
    sanitize: (obj) => Promise.resolve({ result: { message: (obj && obj.message) || '' }, skip: false }),
    cheerFilter: (message) => Promise.resolve(String(message || '').replace(CHEER, '$1').replace(/\s{2,}/g, ' ').trim()),
    setField: (key, value) => { fieldData[key] = value; },
    getOverlayStatus: () => ({ isEditorMode: !!R.preview, muted: false }),
    resumeQueue: resume,
  };

  // ---------- Démarrage ----------

  function load() {
    fire('onWidgetLoad', {
      channel,
      currency,
      fieldData,
      recents: recents(state),
      session: { data: sessionData(state), settings: { autoReset: false } },
      overlay: { isEditorMode: !!R.preview, muted: false },
      emulated: false,
    });
    connect();
  }

  function onRelaisEvent(ev, test) {
    ev = Object.assign({}, ev, { test: !!test });
    switch (ev.kind) {
      case 'follow': return emit('follower-latest', latest(ev));
      case 'sub': case 'resub': case 'giftsub': case 'giftbomb': return emit('subscriber-latest', latest(ev));
      case 'cheer': return emit('cheer-latest', latest(ev));
      case 'tip': return emit('tip-latest', latest(ev));
      case 'raid': return emit('raid-latest', latest(ev));
      case 'redeem':
        return emit('event', {
          type: 'channelPointsRedemption', provider: ev.platform || 'twitch', createdAt: iso(ev.ts), isTest: !!ev.test,
          data: { username: (ev.user || '').toLowerCase(), displayName: ev.user, redemption: ev.reward || '', message: ev.message || '', amount: ev.amount || 0 },
        });
      case 'chat': return emit('message', chatMessage(ev));
      case 'chat_delete': return emit('delete-message', { msgId: ev.msgId });
      case 'chat_purge': return emit('delete-messages', { userId: ev.userId || ev.login });
      case 'alert_skip': return emit('event:skip', {});
    }
  }

  function connect() {
    ws = new WebSocket(`ws://${location.host}/ws`);
    ws.onopen = () => { while (outbox.length) ws.send(JSON.stringify(outbox.shift())); };
    ws.onmessage = (m) => {
      let msg;
      try { msg = JSON.parse(m.data); } catch { return; }
      if (msg.type === 'hello') { if (window.__relaisVersion && window.__relaisVersion !== msg.version) location.reload(); window.__relaisVersion = msg.version; }
      else if (msg.type === 'event') onRelaisEvent(msg.event || {}, msg.test);
      else if (msg.type === 'state' && !!msg.preview === !!R.preview) {
        const before = counterValues(state);
        state = msg.state || {};
        const after = counterValues(state);
        for (const [k, c] of Object.entries(after)) {
          if (!before[k] || before[k].value !== c.value) emit('bot:counter', { counter: c.counter, value: c.value });
        }
        fire('onSessionUpdate', { session: sessionData(state) });
      } else if (msg.type === 'kv') {
        kv[msg.key] = msg.value;
        emit('kvstore:update', { data: { key: `customWidget.${msg.key}`, value: msg.value } });
      } else if (msg.type === 'se_button' && msg.id === R.id) {
        emit('widget-button', { listener: 'widget-button', field: msg.field, value: msg.value });
      } else if (msg.type === 'config' && msg.id === R.id) {
        location.reload();
      }
    };
    ws.onclose = () => setTimeout(connect, 2000);
  }

  // Le code du widget est placé après ce script : il a enregistré ses écouteurs
  // avant que la page ne soit prête, comme sur StreamElements.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(load, 0));
  else setTimeout(load, 0);
})();
