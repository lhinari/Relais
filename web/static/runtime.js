// Petit moteur commun aux widgets : réglages, état et événements en direct.

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const fmtNum = v => (typeof v === 'number' ? (Number.isInteger(v) ? v : Math.round(v)).toLocaleString('fr-FR') : v);

/** Remplace {user}, {amount}… et met les valeurs en évidence. */
export function fill(tpl, ev, highlight = true) {
  return esc(tpl).replace(/\{(\w+)\}/g, (_, k) => {
    const v = ev[k];
    if (v === undefined || v === null || v === '') return '';
    return highlight ? `<span class="hl">${esc(fmtNum(v))}</span>` : esc(fmtNum(v));
  });
}

export function setCss(id, text) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('style');
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = text || '';
}

export function hexA(hex, pct) {
  const h = String(hex || '#000').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h.slice(0, 6), 16) || 0;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${pct / 100})`;
}

/** Applique un style de texte commun (police, couleurs, fond…) via des variables CSS. */
export function applyTextStyle(st, el = document.documentElement) {
  const vars = {
    '--font': `'${st.font}'`, '--size': st.size + 'px', '--weight': st.weight, '--color': st.color,
    '--accent': st.accent, '--align': st.align, '--bg': st.bg ? hexA(st.bgColor, st.bgOpacity) : 'transparent',
    '--radius': st.radius + 'px', '--pad': st.bg ? st.padding + 'px' : '0px',
    '--justify': { left: 'flex-start', center: 'center', right: 'flex-end' }[st.align] || 'center',
  };
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  document.body.classList.toggle('shadow', !!st.shadow);
}

// Polices importées dans la médiathèque : disponibles par leur nom de fichier.
async function loadFonts() {
  try {
    const list = await (await fetch('/api/media', { cache: 'no-store' })).json();
    const css = list.filter(m => /\.(ttf|otf|woff2?)$/i.test(m.name))
      .map(m => `@font-face { font-family: '${m.name.replace(/\.[^.]+$/, '').replace(/'/g, '')}'; src: url('${m.url}'); font-display: block; }`)
      .join('\n');
    setCss('relais-fonts', css);
  } catch {}
}

export const isPreview = new URLSearchParams(location.search).get('preview') === '1';

export function boot({ onSettings, onEvent, onState }) {
  const id = location.pathname.split('/').pop();
  async function load() {
    try {
      const r = await fetch('/api/widgets/' + id, { cache: 'no-store' });
      if (r.ok) onSettings(await r.json());
    } catch {}
  }
  async function loadState() {
    if (!onState) return;
    try {
      const r = await fetch('/api/state' + (isPreview ? '?preview=1' : ''), { cache: 'no-store' });
      if (r.ok) onState(await r.json());
    } catch {}
  }
  function connect() {
    const ws = new WebSocket(`ws://${location.host}/ws`);
    ws.onopen = loadState;
    ws.onmessage = e => {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'hello') { if (window.__relaisVersion && window.__relaisVersion !== m.version) location.reload(); window.__relaisVersion = m.version; }
      else if (m.type === 'event' && m.event && onEvent) onEvent(m.event, m.test);
      else if (m.type === 'state' && onState && !!m.preview === isPreview) onState(m.state);
      else if (m.type === 'config' && m.id === id) { load(); loadFonts(); }
    };
    ws.onclose = () => setTimeout(connect, 1500);
  }
  Promise.all([loadFonts(), load()]).then(loadState).then(connect);
  return id;
}
