'use strict';
/* Polit — interfície */

const api = window.polit;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('ca-ES', { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('ca-ES', { maximumFractionDigits: 0 });
const rtf = new Intl.RelativeTimeFormat('ca', { numeric: 'auto' });

function fmtBytes(b) {
  if (!b || b < 1) return '0 KB';
  const u = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(4, Math.floor(Math.log(b) / Math.log(1024)));
  return (i >= 3 ? nf : nf0).format(b / 1024 ** i) + ' ' + u[i];
}
function bigBytes(b) { const [n, u] = fmtBytes(b).split(' '); return `${n}<small>${u}</small>`; }
function ago(ms) {
  const d = (ms - Date.now()) / 1000;
  const steps = [[60, 'second'], [3600, 'minute'], [86400, 'hour'], [2592000, 'day'], [31536000, 'month'], [Infinity, 'year']];
  const div = { second: 1, minute: 60, hour: 3600, day: 86400, month: 2592000, year: 31536000 };
  for (const [lim, unit] of steps) if (Math.abs(d) < lim) return rtf.format(Math.round(d / div[unit]), unit);
}
function fmtUptime(s) {
  const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`;
}

/* ---------- Icones ---------- */
const ICONS = {
  sparkles: 'M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z M19 15l.7 1.8 1.8.7-1.8.7L19 20l-.7-1.8-1.8-.7 1.8-.7z M5 2.5l.5 1.3 1.3.5-1.3.5L5 6.1l-.5-1.3-1.3-.5 1.3-.5z',
  trash: 'M4 7h16 M9 7V4.5h6V7 M6 7l1 13h10l1-13 M10 11v5.5 M14 11v5.5',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z M14 3v5h5',
  box: 'M3.5 7.5L12 3.5l8.5 4L12 11.5z M3.5 7.5v9l8.5 4 8.5-4v-9 M12 11.5v9',
  power: 'M12 3v8 M6.3 6.8a7.5 7.5 0 1 0 11.4 0',
  gauge: 'M3.5 17a8.5 8.5 0 1 1 17 0 M12 17l4.5-5.5 M12 17h.01',
  wrench: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3.5 17.5l3 3 5.8-5.8a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.3-.6-.6-2.3z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  windows: 'M4 5.5l7-1v7H4z M13 4.2l7-1v8.3h-7z M4 13.5h7v7l-7-1z M13 13.5h7v8.3l-7-1z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3 12h18 M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z',
  layers: 'M12 3l9 5-9 5-9-5z M3 13l9 5 9-5 M3 17.5l9 5 9-5',
  image: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z M4 16l5-5 4 4 2.5-2.5L20 17 M15.5 8.5h.01',
  cpu: 'M7 7h10v10H7z M10 10h4v4h-4z M10 3v4 M14 3v4 M10 17v4 M14 17v4 M3 10h4 M3 14h4 M17 10h4 M17 14h4',
  alert: 'M12 3.5L2.5 20h19z M12 10v4.5 M12 17.5h.01',
  download: 'M12 4v11 M7 10.5l5 5 5-5 M5 20h14',
  folder: 'M3.5 6.5a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20.5 20.5l-4.5-4.5',
  refresh: 'M20 11a8 8 0 0 0-14.6-4.5L4 8 M4 4v4h4 M4 13a8 8 0 0 0 14.6 4.5L20 16 M20 20v-4h-4',
  film: 'M4 4h16v16H4z M8 4v16 M16 4v16 M4 8h4 M4 12h4 M4 16h4 M16 8h4 M16 12h4 M16 16h4',
  archive: 'M3.5 4.5h17v4h-17z M5 8.5v11h14v-11 M10 12.5h4',
  disc: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  package: 'M12 3l8 4.5v9L12 21l-8-4.5v-9z M12 12l8-4.5 M12 12L4 7.5 M12 12v9 M8 5.3l8 4.4',
  music: 'M9 18V5.5l11-2V16 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  arrowLeft: 'M19 12H5 M11 6l-6 6 6 6',
  arrowRight: 'M5 12h14 M13 6l6 6-6 6',
  shield: 'M12 3l7.5 3v6c0 4.5-3.2 7.8-7.5 9-4.3-1.2-7.5-4.5-7.5-9V6z',
  dns: 'M4 5h16v5H4z M4 14h16v5H4z M7.5 7.5h.01 M7.5 16.5h.01',
  explorer: 'M3.5 6.5a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z M8.5 14a3.5 3.5 0 0 0 6.4 2 M15.5 13a3.5 3.5 0 0 0-6.4-2',
  storage: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  x: 'M6 6l12 12 M18 6L6 18',
  chevron: 'M6 9l6 6 6-6',
};
const icon = (name, size = 18, sw = 1.8) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[name] || ''}"/></svg>`;

/* ---------- Temes de cada mòdul ---------- */
const THEMES = {
  smart:   { b1: '#2c0f47', b2: '#120826', g1: '#b8329c', g2: '#4b2bd6', a1: '#ff5fb7', a2: '#7b5cff' },
  junk:    { b1: '#08393a', b2: '#051922', g1: '#16b386', g2: '#1a68a8', a1: '#3fe6a8', a2: '#15a0cc' },
  large:   { b1: '#3e1c0b', b2: '#1a0b07', g1: '#e06e28', g2: '#a8335a', a1: '#ffb23a', a2: '#ff5a5f' },
  apps:    { b1: '#0d2149', b2: '#070e26', g1: '#2e78ff', g2: '#6a3bd6', a1: '#5aaeff', a2: '#6a5cff' },
  startup: { b1: '#382806', b2: '#171004', g1: '#d6a51c', g2: '#c55826', a1: '#ffd84a', a2: '#ff8a3d' },
  monitor: { b1: '#06303f', b2: '#04131c', g1: '#15afcf', g2: '#2a58cf', a1: '#4be3ff', a2: '#3a7bff' },
  maint:   { b1: '#2c0f40', b2: '#100820', g1: '#8a4bff', g2: '#cc3a9e', a1: '#c07bff', a2: '#ff5fb7' },
};

const MODULES = [
  { id: 'smart', group: null, name: 'Escaneig intel·ligent', icon: 'sparkles' },
  { id: 'junk', group: 'Neteja', name: 'Brossa del sistema', icon: 'trash' },
  { id: 'large', group: 'Neteja', name: 'Fitxers grans', icon: 'file' },
  { id: 'apps', group: 'Aplicacions', name: 'Desinstal·lador', icon: 'box' },
  { id: 'startup', group: 'Aplicacions', name: 'Elements d\'inici', icon: 'power' },
  { id: 'monitor', group: 'Rendiment', name: 'Monitor', icon: 'gauge' },
  { id: 'maint', group: 'Rendiment', name: 'Manteniment', icon: 'wrench' },
];

/* ---------- Il·lustració 3D (esfera de vidre) ---------- */
let orbN = 0;
function orb(theme, glyph, cls = '') {
  const t = THEMES[theme], n = ++orbN;
  return `<svg class="orb ${cls}" viewBox="0 0 220 220" aria-hidden="true">
  <defs>
    <linearGradient id="og${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.a1}"/><stop offset="1" stop-color="${t.a2}"/></linearGradient>
    <radialGradient id="oh${n}" cx=".32" cy=".18" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="os${n}" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="gl${n}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${t.a2}" stop-opacity=".55"/><stop offset="1" stop-color="${t.a2}" stop-opacity="0"/></radialGradient>
    <filter id="ob${n}"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <circle cx="110" cy="104" r="104" fill="url(#gl${n})"/>
  <ellipse cx="110" cy="196" rx="58" ry="9" fill="#000" opacity=".35" filter="url(#ob${n})"/>
  <rect x="40" y="30" width="140" height="140" rx="46" fill="url(#og${n})"/>
  <rect x="40" y="30" width="140" height="140" rx="46" fill="url(#os${n})"/>
  <rect x="40" y="30" width="140" height="140" rx="46" fill="url(#oh${n})"/>
  <rect x="41" y="31" width="138" height="138" rx="45" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>
  <g transform="translate(70 60) scale(3.33)" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.25))"><path d="${ICONS[glyph]}"/></g>
</svg>`;
}

/* ---------- Conseqüències d'esborrar ---------- */
function impactChip(imp) {
  if (!imp) return '';
  return `<span class="imp ${imp.level}">${icon(imp.level === 'warn' ? 'alert' : 'check', 12, 2.2)}${esc(imp.keeps)}</span>`;
}

/* ---------- Modal i avisos ---------- */
function confirmBox({ title, body = '', list = null, ok = 'D\'acord', cancel = 'Cancel·la', danger = false, glyph = 'alert' }) {
  return new Promise(resolve => {
    const box = $('#modalBox'), back = $('#modal');
    box.innerHTML = `<div class="mi">${icon(glyph, 26, 1.8)}</div><h3>${esc(title)}</h3><p>${body}</p>
      ${list ? `<ul>${list.map(([a, b, extra]) => `<li><div class="li-main"><span>${esc(a)}</span>${extra || ''}</div><span>${esc(b)}</span></li>`).join('')}</ul>` : ''}
      <div class="actions">${cancel ? `<button class="btn ghost" data-r="0">${esc(cancel)}</button>` : ''}<button class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(ok)}</button></div>`;
    back.classList.add('on');
    const done = (v) => { back.classList.remove('on'); back.onclick = null; document.onkeydown = null; resolve(v); };
    back.onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); else if (e.target === back) done(false); };
    document.onkeydown = (e) => { if (e.key === 'Escape') done(false); };
    $('[data-r="1"]', box).focus();
  });
}
let toastT;
function toast(msg, err = false) {
  const t = $('#toast');
  t.innerHTML = (err ? icon('alert', 16) : icon('check', 16)) + `<span>${esc(msg)}</span>`;
  t.classList.toggle('err', err); t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3800);
}

/* ---------- Estat compartit ---------- */
const cache = { junk: null, apps: null, startup: null };
let current = null;

function hero({ theme, glyph, title, lead, features = [], extra = '' }) {
  return `<div class="hero">${orb(theme, glyph)}<h1>${title}</h1><p class="lead">${lead}</p>
    ${features.length ? `<div class="features">${features.map(([i, b, s]) => `<div class="feature"><div class="fi">${icon(i, 17)}</div><div><b>${b}</b><span>${s}</span></div></div>`).join('')}</div>` : ''}
    ${extra}</div>`;
}
function ctaRow(label, { busy = false, disabled = false, left = '', right = '' } = {}) {
  return `<div class="cta-row">${left ? `<div class="side">${left}</div>` : ''}<div class="cta-wrap ${busy ? 'busy' : ''}"><button class="cta" id="cta" ${busy || disabled ? 'disabled' : ''}>${label}</button></div>${right ? `<div class="side right">${right}</div>` : ''}</div>`;
}
function scanning(theme, glyph, title, status) {
  return `<div class="hero">${orb(theme, glyph, 'pulse')}<h1>${title}</h1><p class="status" id="status">${status}</p></div>${ctaRow('', { busy: true })}`;
}
function doneScreen(theme, title, lead, again = 'Fet') {
  return `<div class="hero">${orb(theme, 'check')}<h1>${title}</h1><p class="lead">${lead}</p></div>${ctaRow(again)}`;
}

/* ================================================================== */
/* Escaneig intel·ligent                                               */
/* ================================================================== */
const smart = {
  state: 'intro', freed: 0,
  render(el) {
    if (this.state === 'intro') {
      el.innerHTML = hero({
        theme: 'smart', glyph: 'sparkles', title: 'Escaneig intel·ligent',
        lead: 'Una sola passada per netejar la brossa, revisar què s\'obre quan arrenca Windows i veure què tens instal·lat.',
        features: [['trash', 'Neteja', 'Fitxers temporals, memòries cau i informes d\'errors.'], ['power', 'Rendiment', 'Programes que s\'obren sols i alenteixen l\'inici.'], ['box', 'Aplicacions', 'Què tens instal·lat i quant espai ocupa.']],
      }) + ctaRow('Escaneja');
      $('#cta', el).onclick = () => this.scan(el);
    } else if (this.state === 'scanning') {
      el.innerHTML = scanning('smart', 'sparkles', 'Analitzant el teu PC…', 'Preparant…');
    } else if (this.state === 'results') {
      const junk = cache.junk, sel = junk.filter(c => c.on), total = sel.reduce((s, c) => s + c.size, 0);
      const st = cache.startup || [], active = st.filter(s => s.enabled).length;
      const apps = cache.apps || [], appsSize = apps.reduce((s, a) => s + a.size, 0);
      el.innerHTML = `<div class="head"><div><h2>Resultats de l'escaneig</h2><div class="big">Tot a punt</div></div></div>
        <div class="hero" style="justify-content:center"><div class="cards" style="width:100%;max-width:900px">
          <div class="card" style="--c1:${THEMES.junk.a1};--c2:${THEMES.junk.a2}"><div class="ci">${icon('trash', 22)}</div><h3>Neteja</h3><div class="val">${fmtBytes(total)}</div><p>de brossa que es pot eliminar amb seguretat.</p><div class="foot"><span class="link" data-go="junk">Revisa els detalls ${icon('arrowRight', 14)}</span></div></div>
          <div class="card" style="--c1:${THEMES.startup.a1};--c2:${THEMES.startup.a2}"><div class="ci">${icon('power', 22)}</div><h3>Rendiment</h3><div class="val">${active}</div><p>programes s'obren automàticament en iniciar Windows.</p><div class="foot"><span class="link" data-go="startup">Gestiona l'inici ${icon('arrowRight', 14)}</span></div></div>
          <div class="card" style="--c1:${THEMES.apps.a1};--c2:${THEMES.apps.a2}"><div class="ci">${icon('box', 22)}</div><h3>Aplicacions</h3><div class="val">${apps.length}</div><p>aplicacions instal·lades${appsSize ? `, que ocupen uns ${fmtBytes(appsSize)}` : ''}.</p><div class="foot"><span class="link" data-go="apps">Obre el desinstal·lador ${icon('arrowRight', 14)}</span></div></div>
        </div></div>` + ctaRow('Executa', { disabled: !total, left: `<button class="btn ghost" id="back">${icon('arrowLeft', 15)} Torna a començar</button>` });
      $$('[data-go]', el).forEach(n => n.onclick = () => go(n.dataset.go));
      $('#back', el).onclick = () => { this.state = 'intro'; this.render(el); };
      $('#cta', el).onclick = () => this.run(el, sel);
    } else if (this.state === 'cleaning') {
      el.innerHTML = scanning('smart', 'sparkles', 'Netejant…', 'Eliminant fitxers innecessaris');
    } else if (this.state === 'done') {
      el.innerHTML = doneScreen('smart', 'Fet!', `Has alliberat <b style="color:#fff">${fmtBytes(this.freed)}</b>. Alguns fitxers en ús per altres programes s'han deixat on eren.`, 'Fet');
      $('#cta', el).onclick = () => { this.state = 'intro'; this.render(el); };
    }
  },
  async scan(el) {
    this.state = 'scanning'; this.render(el);
    const off = api.on('junk:progress', p => { const s = $('#status'); if (s && p.name) s.textContent = `Analitzant: ${p.name}…`; });
    try {
      const [junk, startup, apps] = await Promise.all([api.junkScan(), api.startupList(), api.appsList()]);
      cache.junk = junk; cache.startup = startup; cache.apps = apps;
      junkView.state = 'results'; refreshBadges();
      this.state = 'results';
    } catch (e) { toast('No s\'ha pogut completar l\'escaneig', true); this.state = 'intro'; }
    off();
    if (current === 'smart') this.render($('#view .view'));
    else if (current === 'junk' && junkView.state === 'results') junkView.render($('#view .view'));
  },
  async run(el, sel) {
    const ok = await confirmBox({ title: 'Netejar la brossa?', glyph: 'trash', body: 'S\'eliminaran definitivament aquests fitxers. Són temporals i memòries cau que Windows i les aplicacions tornen a crear quan cal. <b style="color:#fff">No es tancarà cap sessió</b> ni s\'esborraran contrasenyes, historial o documents. Pots veure els efectes de cada tipus a «Brossa del sistema».', list: sel.filter(c => c.size).map(c => [c.name, fmtBytes(c.size), impactChip(c.impact)]), ok: 'Neteja' });
    if (!ok) return;
    this.state = 'cleaning'; this.render(el);
    const r = await api.junkClean(sel.map(c => c.id));
    this.freed = r.freed; cache.junk = null; junkView.state = 'intro'; refreshBadges(); updateDisk();
    this.state = 'done';
    if (current === 'smart') this.render($('#view .view'));
  },
};

/* ================================================================== */
/* Brossa del sistema                                                  */
/* ================================================================== */
const junkView = {
  state: 'intro', freed: 0,
  render(el) {
    if (this.state === 'intro') {
      el.innerHTML = hero({
        theme: 'junk', glyph: 'trash', title: 'Brossa del sistema',
        lead: 'Allibera espai eliminant fitxers temporals, memòries cau i restes que Windows i les aplicacions van acumulant.',
        features: [['clock', 'Fitxers temporals', 'Restes d\'instal·lacions i aplicacions.'], ['globe', 'Navegadors i aplicacions', 'Memòria cau de Chrome, Edge, Firefox, Discord, Teams…'], ['alert', 'Informes d\'errors', 'Bolcats de memòria que ja no serveixen.']],
      }) + ctaRow('Escaneja');
      $('#cta', el).onclick = () => this.scan(el);
    } else if (this.state === 'scanning') {
      el.innerHTML = scanning('junk', 'trash', 'Buscant brossa…', 'Preparant…');
    } else if (this.state === 'results') {
      const list = cache.junk;
      const found = list.reduce((s, c) => s + c.size, 0);
      const draw = () => {
        const sel = list.filter(c => c.on && c.size).reduce((s, c) => s + c.size, 0);
        $('#selTotal', el).innerHTML = bigBytes(sel);
        $('#cta', el).disabled = !sel;
      };
      el.innerHTML = `<div class="head"><div><h2>Seleccionat de ${fmtBytes(found)} trobats</h2><div class="big" id="selTotal"></div></div>
          <div class="toolbar"><button class="btn ghost sm" id="selAll">Selecciona-ho tot</button><button class="btn ghost sm" id="selNone">Cap</button></div></div>
        <div class="note">${icon('shield', 16)} <span>Cap d'aquestes opcions tanca les teves sessions ni esborra contrasenyes, historial, documents o partides desades. Obre «Què passa si ho esborro?» per veure els efectes de cadascuna.</span></div>
        <div class="scroll"><div class="list">${list.map(c => `
          <div class="jrow ${c.size ? '' : 'off'}">
            <label class="row">
              <input type="checkbox" class="ck" data-id="${c.id}" ${c.on && c.size ? 'checked' : ''} ${c.size ? '' : 'disabled'}>
              <div class="ri">${icon(c.icon, 20)}</div>
              <div class="meta"><div class="title">${esc(c.name)}${c.denied ? '<span class="tag warn">Accés parcial</span>' : ''}</div><div class="sub">${esc(c.desc)}${c.count ? ` · ${nf0.format(c.count)} elements` : ''}</div>
                ${c.impact ? `<div class="impline">${impactChip(c.impact)}<button class="more" data-more="${c.id}">Què passa si ho esborro? ${icon('chevron', 13, 2)}</button></div>` : ''}</div>
              <div class="size">${c.size ? fmtBytes(c.size) : '—'}</div>
            </label>
            ${c.impact ? `<div class="impact-detail" id="imp-${c.id}" hidden>${esc(c.impact.text)}</div>` : ''}
          </div>`).join('')}</div>
          ${list.some(c => c.denied) ? `<div class="note" style="margin-top:12px">${icon('shield', 16)} Algunes carpetes del sistema només es poden netejar del tot si obres Polit com a administrador.</div>` : ''}
        </div>` + ctaRow('Neteja', { left: `<button class="btn ghost" id="rescan">${icon('refresh', 15)} Torna a escanejar</button>` });
      $$('input.ck', el).forEach(ck => ck.onchange = () => { list.find(c => c.id === ck.dataset.id).on = ck.checked; draw(); });
      $$('[data-more]', el).forEach(b => b.onclick = (e) => {
        e.preventDefault(); e.stopPropagation();
        const d = $('#imp-' + b.dataset.more, el); d.hidden = !d.hidden; b.classList.toggle('open', !d.hidden);
      });
      const setAll = v => { list.forEach(c => { if (c.size) c.on = v; }); $$('input.ck:not(:disabled)', el).forEach(ck => ck.checked = v); draw(); };
      $('#selAll', el).onclick = () => setAll(true);
      $('#selNone', el).onclick = () => setAll(false);
      $('#rescan', el).onclick = () => this.scan(el);
      $('#cta', el).onclick = () => this.clean(el);
      draw();
    } else if (this.state === 'cleaning') {
      el.innerHTML = scanning('junk', 'trash', 'Netejant…', 'Eliminant fitxers');
    } else if (this.state === 'done') {
      el.innerHTML = doneScreen('junk', 'Neteja completada', `Has alliberat <b style="color:#fff">${fmtBytes(this.freed)}</b>. Els fitxers que estaven en ús s'han deixat on eren.`);
      $('#cta', el).onclick = () => { this.state = 'intro'; this.render(el); };
    }
  },
  async scan(el) {
    this.state = 'scanning'; this.render(el);
    const off = api.on('junk:progress', p => { const s = $('#status'); if (s && p.name) s.textContent = `${p.index + 1} de ${p.total} · ${p.name}`; });
    try { cache.junk = await api.junkScan(); this.state = 'results'; refreshBadges(); }
    catch { toast('No s\'ha pogut escanejar', true); this.state = 'intro'; }
    off();
    if (current === 'junk') this.render($('#view .view'));
  },
  async clean(el) {
    const sel = cache.junk.filter(c => c.on && c.size);
    const warn = sel.filter(c => c.impact && c.impact.level === 'warn');
    const ok = await confirmBox({
      title: 'Netejar la brossa seleccionada?', glyph: 'trash',
      body: 'Aquests fitxers s\'eliminaran definitivament. No es tancarà cap sessió.'
        + warn.map(c => `<span class="warnbox">${icon('alert', 15)} <span><b>${esc(c.name)}:</b> ${esc(c.impact.text)}</span></span>`).join(''),
      list: sel.map(c => [c.name, fmtBytes(c.size), impactChip(c.impact)]), ok: 'Neteja', danger: warn.length > 0,
    });
    if (!ok) return;
    this.state = 'cleaning'; this.render(el);
    const off = api.on('junk:cleanProgress', p => { const s = $('#status'); if (s) s.textContent = `${p.index + 1} de ${p.total} · ${p.name}`; });
    const r = await api.junkClean(sel.map(c => c.id));
    off();
    this.freed = r.freed; cache.junk = null; refreshBadges(); updateDisk();
    this.state = 'done';
    if (current === 'junk') this.render($('#view .view'));
  },
};

/* ================================================================== */
/* Fitxers grans                                                       */
/* ================================================================== */
const TYPES = [
  { id: 'all', name: 'Tots' },
  { id: 'video', name: 'Vídeos', icon: 'film', ext: ['mp4', 'mkv', 'avi', 'mov', 'wmv', 'webm', 'm4v', 'flv', 'ts'] },
  { id: 'archive', name: 'Comprimits', icon: 'archive', ext: ['zip', 'rar', '7z', 'tar', 'gz', 'xz', 'bz2', 'zst'] },
  { id: 'disc', name: 'Imatges de disc', icon: 'disc', ext: ['iso', 'img', 'vhd', 'vhdx', 'vmdk', 'vdi', 'qcow2', 'dmg'] },
  { id: 'install', name: 'Instal·ladors', icon: 'package', ext: ['exe', 'msi', 'msix', 'appx', 'apk'] },
  { id: 'audio', name: 'Àudio', icon: 'music', ext: ['mp3', 'flac', 'wav', 'm4a', 'm4b', 'ogg', 'aac', 'opus'] },
  { id: 'other', name: 'Altres', icon: 'file' },
];
function typeOf(name) {
  const e = (name.split('.').pop() || '').toLowerCase();
  return TYPES.find(t => t.ext && t.ext.includes(e)) || TYPES[TYPES.length - 1];
}
const large = {
  state: 'intro', min: 100, data: null, filter: 'all', sel: new Set(),
  render(el) {
    if (this.state === 'intro') {
      const opts = [[50, '50 MB'], [100, '100 MB'], [500, '500 MB'], [1024, '1 GB']];
      el.innerHTML = hero({
        theme: 'large', glyph: 'file', title: 'Fitxers grans i antics',
        lead: 'Troba els fitxers que més espai ocupen a la teva carpeta d\'usuari: vídeos oblidats, instal·ladors vells, imatges de disc…',
        extra: `<div style="margin-top:18px;display:flex;flex-direction:column;align-items:center;gap:10px"><span class="status">Mida mínima</span><div class="pills" id="minPills">${opts.map(([v, l]) => `<div class="pill ${v === this.min ? 'on' : ''}" data-v="${v}">${l}</div>`).join('')}</div></div>`,
      }) + ctaRow('Escaneja');
      $$('#minPills .pill', el).forEach(p => p.onclick = () => { this.min = +p.dataset.v; $$('#minPills .pill', el).forEach(x => x.classList.toggle('on', x === p)); });
      $('#cta', el).onclick = () => this.scan(el);
    } else if (this.state === 'scanning') {
      el.innerHTML = scanning('large', 'file', 'Buscant fitxers grans…', 'Començant…') ;
      $('.cta-row', el).insertAdjacentHTML('beforeend', `<div class="side right"><button class="btn ghost" id="stop">Atura</button></div>`);
      $('#stop', el).onclick = () => api.largeCancel();
    } else if (this.state === 'results') {
      const files = this.data.files;
      const counts = {}; files.forEach(f => { const t = typeOf(f.name).id; counts[t] = (counts[t] || 0) + 1; });
      const shown = files.filter(f => this.filter === 'all' || typeOf(f.name).id === this.filter);
      el.innerHTML = `<div class="head"><div><h2>${nf0.format(files.length)} fitxers de més de ${this.min >= 1024 ? '1 GB' : this.min + ' MB'} · ${nf0.format(this.data.scanned)} analitzats</h2><div class="big" id="selTotal"></div></div>
          <div class="pills" id="types">${TYPES.filter(t => t.id === 'all' || counts[t.id]).map(t => `<div class="pill ${t.id === this.filter ? 'on' : ''}" data-t="${t.id}">${t.name}</div>`).join('')}</div></div>
        <div class="scroll"><div class="list">${shown.length ? shown.map(f => { const t = typeOf(f.name); return `
          <label class="row">
            <input type="checkbox" class="ck" data-p="${esc(f.path)}" ${this.sel.has(f.path) ? 'checked' : ''}>
            <div class="ri">${icon(t.icon, 20)}</div>
            <div class="meta"><div class="title" title="${esc(f.name)}">${esc(f.name)}</div><div class="sub" title="${esc(f.dir)}">${esc(f.dir)}</div></div>
            <div class="dim">${esc(ago(f.mtime))}</div>
            <div class="size">${fmtBytes(f.size)}</div>
            <button class="icon-btn" data-reveal="${esc(f.path)}" title="Mostra a la carpeta">${icon('folder', 17)}</button>
          </label>`; }).join('') : '<div class="empty">No s\'ha trobat cap fitxer d\'aquesta mida. Prova amb una mida mínima més petita.</div>'}</div></div>`
        + ctaRow('A la paperera', { left: `<button class="btn ghost" id="back">${icon('arrowLeft', 15)} Nova cerca</button>` });
      const draw = () => {
        const tot = files.filter(f => this.sel.has(f.path)).reduce((s, f) => s + f.size, 0);
        $('#selTotal', el).innerHTML = this.sel.size ? bigBytes(tot) : `${bigBytes(files.reduce((s, f) => s + f.size, 0))}`;
        $('#cta', el).disabled = !this.sel.size;
      };
      $$('input.ck', el).forEach(ck => ck.onchange = () => { ck.checked ? this.sel.add(ck.dataset.p) : this.sel.delete(ck.dataset.p); draw(); });
      $$('[data-reveal]', el).forEach(b => b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); api.reveal(b.dataset.reveal); });
      $$('#types .pill', el).forEach(p => p.onclick = () => { this.filter = p.dataset.t; this.render(el); });
      $('#back', el).onclick = () => { this.state = 'intro'; this.sel.clear(); this.render(el); };
      $('#cta', el).onclick = () => this.trash(el);
      draw();
    }
  },
  async scan(el) {
    this.state = 'scanning'; this.sel.clear(); this.filter = 'all'; this.render(el);
    const off = api.on('large:progress', p => { const s = $('#status'); if (s) s.textContent = `${nf0.format(p.scanned)} fitxers analitzats · ${p.found} trobats`; });
    try { this.data = await api.largeScan(this.min); this.state = 'results'; }
    catch { toast('No s\'ha pogut completar la cerca', true); this.state = 'intro'; }
    off();
    if (current === 'large') this.render($('#view .view'));
  },
  async trash(el) {
    const files = this.data.files.filter(f => this.sel.has(f.path));
    const ok = await confirmBox({ title: `Moure ${files.length} ${files.length === 1 ? 'fitxer' : 'fitxers'} a la paperera?`, glyph: 'trash', body: 'Encara els podràs recuperar des de la paperera de reciclatge.', list: files.map(f => [f.name, fmtBytes(f.size)]), ok: 'Mou a la paperera' });
    if (!ok) return;
    const r = await api.trash(files.map(f => f.path));
    const gone = new Set(r.ok);
    const freed = files.filter(f => gone.has(f.path)).reduce((s, f) => s + f.size, 0);
    this.data.files = this.data.files.filter(f => !gone.has(f.path));
    this.sel.clear();
    r.failed.length ? toast(`${r.failed.length} fitxers no s'han pogut moure (potser estan en ús)`, true) : toast(`${fmtBytes(freed)} moguts a la paperera`);
    updateDisk(); this.render(el);
  },
};

/* ================================================================== */
/* Desinstal·lador                                                     */
/* ================================================================== */
const appsView = {
  q: '', sort: 'name',
  async render(el) {
    if (!cache.apps) {
      el.innerHTML = `<div class="loading"><div><div class="spinner"></div>Carregant les aplicacions…</div></div>`;
      try { cache.apps = await api.appsList(); refreshBadges(); } catch { cache.apps = []; }
      if (current !== 'apps') return;
    }
    const all = cache.apps;
    const total = all.reduce((s, a) => s + a.size, 0);
    el.innerHTML = `<div class="head"><div><h2>${all.length} aplicacions instal·lades</h2><div class="big">${bigBytes(total)}</div></div>
        <div class="toolbar"><div class="search">${icon('search', 15)}<input class="input" id="q" placeholder="Cerca aplicacions" value="${esc(this.q)}"></div>
        <select class="input" id="sort"><option value="name">Per nom</option><option value="size">Per mida</option><option value="date">Per data</option></select>
        <button class="icon-btn" id="reload" title="Actualitza">${icon('refresh', 17)}</button></div></div>
      <div class="scroll"><div class="list" id="alist"></div></div>`;
    $('#sort', el).value = this.sort;
    const draw = () => {
      const q = this.q.toLowerCase();
      let list = all.filter(a => !q || a.name.toLowerCase().includes(q) || a.publisher.toLowerCase().includes(q));
      if (this.sort === 'size') list = [...list].sort((a, b) => b.size - a.size);
      if (this.sort === 'date') list = [...list].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      $('#alist', el).innerHTML = list.length ? list.map(a => `
        <div class="row" data-id="${a.id}">
          <div class="ri img">${a.hasIcon ? '' : `<span class="letter">${esc(a.name[0] || '?')}</span>`}</div>
          <div class="meta"><div class="title">${esc(a.name)}</div><div class="sub">${esc([a.publisher, a.version && (/^v/i.test(a.version) ? a.version : 'v' + a.version)].filter(Boolean).join(' · ') || '—')}</div></div>
          <div class="dim">${a.date ? new Date(a.date).toLocaleDateString('ca-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</div>
          <div class="size">${a.size ? fmtBytes(a.size) : '—'}</div>
          <button class="btn sm" data-un="${a.id}">Desinstal·la</button>
        </div>`).join('') : '<div class="empty">Cap aplicació coincideix amb la cerca.</div>';
      $$('#alist .row', el).forEach(r => {
        const a = all.find(x => x.id === r.dataset.id);
        if (a.hasIcon) loadIcon(api.appIcon, a.id, $('.ri', r), a.name);
      });
      $$('[data-un]', el).forEach(b => b.onclick = () => this.uninstall(all.find(x => x.id === b.dataset.un)));
    };
    $('#q', el).oninput = (e) => { this.q = e.target.value; draw(); };
    $('#sort', el).onchange = (e) => { this.sort = e.target.value; draw(); };
    $('#reload', el).onclick = () => { cache.apps = null; this.render(el); };
    draw();
  },
  async uninstall(a) {
    const ok = await confirmBox({ title: `Desinstal·lar ${a.name}?`, glyph: 'box', body: 'S\'obrirà l\'assistent de desinstal·lació de l\'aplicació. Segueix-ne els passos per acabar. Quan acabis, prem «Actualitza» per refrescar la llista.', ok: 'Desinstal·la', danger: true });
    if (!ok) return;
    try { await api.uninstall(a.id); toast(`S'ha obert el desinstal·lador de ${a.name}`); }
    catch { toast('No s\'ha pogut iniciar el desinstal·lador', true); }
  },
};

const iconMem = new Map();
async function loadIcon(fn, id, holder, name) {
  const key = fn === api.appIcon ? 'a' + id : 's' + id;
  let url = iconMem.get(key);
  if (url === undefined) { try { url = await fn(id); } catch { url = null; } iconMem.set(key, url); }
  if (!holder.isConnected) return;
  holder.innerHTML = url ? `<img src="${url}" alt="">` : `<span class="letter">${esc((name || '?')[0])}</span>`;
}

/* ================================================================== */
/* Elements d'inici                                                    */
/* ================================================================== */
const startupView = {
  async render(el) {
    if (!cache.startup) {
      el.innerHTML = `<div class="loading"><div><div class="spinner"></div>Llegint els elements d'inici…</div></div>`;
      try { cache.startup = await api.startupList(); refreshBadges(); } catch { cache.startup = []; }
      if (current !== 'startup') return;
    }
    const list = cache.startup;
    const head = () => `${list.filter(s => s.enabled).length}<small>de ${list.length} actius</small>`;
    const where = s => s.kind === 'Folder' ? 'Carpeta d\'inici' : s.hive === 'HKCU' ? 'Registre · usuari' : 'Registre · tot l\'equip';
    el.innerHTML = `<div class="head"><div><h2>Programes que s'obren en iniciar Windows</h2><div class="big" id="cnt">${head()}</div></div>
        <div class="toolbar"><button class="icon-btn" id="reload" title="Actualitza">${icon('refresh', 17)}</button></div></div>
      <div class="note">${icon('power', 16)} Desactivar un element no l'esborra: simplement deixa d'obrir-se sol. És el mateix que fa el Gestor de tasques.</div>
      <div class="scroll"><div class="list">${list.length ? list.map(s => `
        <div class="row ${s.enabled ? '' : 'off'}" data-id="${s.id}">
          <div class="ri img"><span class="letter">${esc(s.display[0] || '?')}</span></div>
          <div class="meta"><div class="title">${esc(s.display)}${s.hive === 'HKLM' ? '<span class="tag">Admin</span>' : ''}</div><div class="sub" title="${esc(s.command)}">${esc(where(s))} · ${esc(s.command)}</div></div>
          <input type="checkbox" class="sw" data-id="${s.id}" ${s.enabled ? 'checked' : ''}>
        </div>`).join('') : '<div class="empty">No hi ha cap programa configurat per obrir-se a l\'inici.</div>'}</div></div>`;
    $$('.row', el).forEach(r => { const s = list.find(x => x.id === r.dataset.id); loadIcon(api.startupIcon, s.id, $('.ri', r), s.display); });
    $$('input.sw', el).forEach(sw => sw.onchange = async () => {
      const s = list.find(x => x.id === sw.dataset.id);
      const r = await api.startupToggle(s.id, sw.checked);
      if (r.ok) { s.enabled = sw.checked; sw.closest('.row').classList.toggle('off', !s.enabled); $('#cnt', el).innerHTML = head(); refreshBadges(); toast(`${s.display}: ${s.enabled ? 'activat' : 'desactivat'} a l'inici`); }
      else { sw.checked = !sw.checked; toast(r.error, true); }
    });
    $('#reload', el).onclick = () => { cache.startup = null; this.render(el); };
  },
};

/* ================================================================== */
/* Monitor                                                             */
/* ================================================================== */
const monitor = {
  timer: null, ptimer: null, hist: [],
  gauge(id, label) {
    const r = 56, c = 2 * Math.PI * r;
    return `<div class="gauge"><svg width="132" height="132" viewBox="0 0 132 132">
      <circle cx="66" cy="66" r="${r}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="10"/>
      <circle id="${id}" cx="66" cy="66" r="${r}" fill="none" stroke="url(#gg)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c}" style="transition:stroke-dashoffset .8s ease"/>
    </svg><div class="gv"><b id="${id}v">—</b><span>${label}</span></div></div>`;
  },
  async render(el) {
    const info = await api.info();
    el.innerHTML = `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${THEMES.monitor.a1}"/><stop offset="1" stop-color="${THEMES.monitor.a2}"/></linearGradient>
        <linearGradient id="sf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${THEMES.monitor.a1}" stop-opacity=".45"/><stop offset="1" stop-color="${THEMES.monitor.a1}" stop-opacity="0"/></linearGradient></defs></svg>
      <div class="head"><div><h2>${esc(info.host)}</h2><div class="big">Monitor</div></div></div>
      <div class="scroll"><div class="cards">
        <div class="card center"><h3>Processador</h3>${this.gauge('gCpu', 'en ús')}<p id="cpuSub">${info.cores} fils</p></div>
        <div class="card center"><h3>Memòria</h3>${this.gauge('gMem', 'en ús')}<p id="memSub"></p></div>
        <div class="card center"><h3>Disc C:</h3>${this.gauge('gDisk', 'ple')}<p id="diskSub"></p></div>
      </div>
      <div class="card" style="margin-top:16px"><div style="display:flex;align-items:center;justify-content:space-between"><h3>Consells</h3><span class="status" id="tipsWhen">S'actualitzen sols cada pocs segons</span></div>
        <div id="tips" class="tips"><div class="status">Analitzant el sistema…</div></div></div>
      <div class="cards two" style="margin-top:16px">
        <div class="card"><h3>Activitat del processador</h3><svg class="spark" id="spark" viewBox="0 0 300 110" preserveAspectRatio="none"></svg>
          <dl class="kv" style="margin-top:6px"><dt>Model</dt><dd title="${esc(info.cpu)}">${esc(info.cpu)}</dd><dt>Windows</dt><dd>${esc(info.release)} · ${esc(info.arch)}</dd><dt>Temps en marxa</dt><dd id="uptime">—</dd></dl></div>
        <div class="card"><h3>Què fa servir més memòria</h3><div id="procs"><div class="status">Carregant…</div></div></div>
      </div>
      <div class="card" style="margin-top:16px"><h3>Unitats</h3><div id="drives" style="display:flex;flex-direction:column;gap:12px;margin-top:6px"></div></div>
      </div>`;
    this.procs = null; this.tipsHtml = '';
    if (!cache.startup) api.startupList().then(s => { cache.startup = s; refreshBadges(); }).catch(() => { });
    $('#tips', el).onclick = (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const [kind, arg] = b.dataset.act.split(':');
      if (kind === 'go') go(arg);
      else api.maint(arg).then(m => toast(m)).catch(() => toast('No s\'ha pogut obrir', true));
    };
    this.tick(); this.ptick();
    this.timer = setInterval(() => this.tick(), 1500);
    this.ptimer = setInterval(() => this.ptick(), 4000);
  },
  setGauge(id, pct, text) {
    const c = $('#' + id); if (!c) return;
    const len = 2 * Math.PI * 56;
    c.style.strokeDashoffset = len * (1 - Math.min(100, pct) / 100);
    $('#' + id + 'v').textContent = text ?? Math.round(pct) + '%';
  },
  async tick() {
    const s = await api.stats();
    if (current !== 'monitor') return;
    this.last = s;
    this.hist.push(s.cpu); if (this.hist.length > 60) this.hist.shift();
    this.setGauge('gCpu', s.cpu);
    const used = s.memTotal - s.memFree;
    this.setGauge('gMem', used / s.memTotal * 100);
    $('#memSub').textContent = `${fmtBytes(used)} de ${fmtBytes(s.memTotal)}`;
    const c = s.drives.find(d => d.letter === 'C') || s.drives[0];
    if (c) { this.setGauge('gDisk', (c.total - c.free) / c.total * 100); $('#diskSub').textContent = `${fmtBytes(c.free)} lliures de ${fmtBytes(c.total)}`; }
    $('#uptime').textContent = fmtUptime(s.uptime);
    const pts = this.hist.map((v, i) => `${(i / 59) * 300},${108 - v * 1.04}`);
    const off = (60 - this.hist.length) / 59 * 300;
    const p2 = this.hist.map((v, i) => `${off + (i / 59) * 300},${108 - v * 1.04}`).join(' ');
    $('#spark').innerHTML = pts.length > 1 ? `<polygon points="${off},110 ${p2} 300,110" fill="url(#sf)"/><polyline points="${p2}" fill="none" stroke="${THEMES.monitor.a1}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>` : '';
    $('#drives').innerHTML = s.drives.map(d => { const u = (d.total - d.free) / d.total * 100; return `<div><div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span><b>${d.letter}:</b></span><span class="status">${fmtBytes(d.free)} lliures de ${fmtBytes(d.total)}</span></div><div class="bar"><i style="width:${u}%"></i></div></div>`; }).join('');
  },
  async ptick() {
    const pr = await api.processes();
    if (current !== 'monitor' || !$('#procs')) return;
    this.procs = pr;
    const p = pr.byMem;
    const max = Math.max(1, ...p.map(x => x.mem));
    $('#procs').innerHTML = p.map(x => `<div class="proc"><span class="n">${esc(niceName(x.name))}${x.count > 1 ? ` <span class="status">×${x.count}</span>` : ''}</span><div class="bar"><i style="width:${x.mem / max * 100}%"></i></div><span class="m">${fmtBytes(x.mem)}</span></div>`).join('');
    this.renderTips();
  },
  renderTips() {
    const box = $('#tips'); if (!box || !this.last) return;
    const tips = buildTips(this.last, this.procs, this.hist);
    const html = tips.map(t => `
      <div class="tip ${t.level}">
        <div class="tip-ic">${icon(t.icon, 18, 2)}</div>
        <div class="tip-body"><div class="tip-title">${t.title}</div><div class="tip-text">${t.text}</div></div>
        <div class="tip-actions">${(t.actions || []).map(a => `<button class="btn sm" data-act="${a.act}">${a.label}</button>`).join('')}</div>
      </div>`).join('');
    if (html !== this.tipsHtml) { box.innerHTML = html; this.tipsHtml = html; }
  },
  leave() { clearInterval(this.timer); clearInterval(this.ptimer); },
};

/* ---------- Consells dinàmics ---------- */
const NICE = {
  zen: 'Zen', chrome: 'Google Chrome', msedge: 'Microsoft Edge', firefox: 'Firefox', brave: 'Brave', opera: 'Opera', vivaldi: 'Vivaldi',
  discord: 'Discord', 'ms-teams': 'Microsoft Teams', teams: 'Microsoft Teams', spotify: 'Spotify', steam: 'Steam', steamwebhelper: 'Steam',
  slack: 'Slack', code: 'VS Code', explorer: 'Explorador de Windows', svchost: 'Serveis de Windows', 'memory compression': 'Compressió de memòria de Windows',
  msmpeng: 'Antivirus de Windows', searchindexer: 'Indexador de cerca de Windows', tiworker: 'Windows Update', trustedinstaller: 'Windows Update',
  dwm: 'Gestor de finestres de Windows', system: 'Sistema', onedrive: 'OneDrive', claude: 'Claude', wallpaper64: 'Wallpaper Engine',
};
const niceName = (n) => NICE[String(n).toLowerCase()] || n;
const SYSTEM = new Set(['svchost', 'system', 'memory compression', 'msmpeng', 'searchindexer', 'tiworker', 'trustedinstaller', 'dwm', 'csrss', 'registry', 'lsass', 'wmiprvse', 'audiodg', 'searchhost', 'mpdefendercoreservice', 'services', 'wininit', 'smss', 'fontdrvhost', 'sihost', 'runtimebroker']);
const BROWSERS = new Set(['zen', 'chrome', 'msedge', 'firefox', 'brave', 'opera', 'vivaldi']);
const isSys = (n) => SYSTEM.has(String(n).toLowerCase());
const SEV = { critical: 0, warn: 1, info: 2, ok: 3 };

function buildTips(s, procs, hist) {
  const tips = [];
  const B = (n) => `<b>${esc(n)}</b>`;
  const taskmgr = { label: 'Gestor de tasques', act: 'maint:taskmgr' };

  // Disc
  for (const d of s.drives) {
    const freePct = d.free / d.total * 100;
    const isC = d.letter === 'C';
    if (freePct < 10 || (isC && d.free < 15 * 1024 ** 3)) {
      tips.push({ level: 'critical', icon: 'storage', title: `El disc ${d.letter}: està gairebé ple`,
        text: `Només queden ${B(fmtBytes(d.free))} lliures (${nf0.format(freePct)}%).${isC ? ' Amb menys d\'un 10% lliure, Windows va més lent i les actualitzacions poden fallar.' : ''}`,
        actions: isC ? [{ label: 'Neteja brossa', act: 'go:junk' }, { label: 'Fitxers grans', act: 'go:large' }] : [] });
    } else if (isC && freePct < 20) {
      tips.push({ level: 'warn', icon: 'storage', title: 'El disc C: s\'està omplint',
        text: `Queden ${B(fmtBytes(d.free))} lliures (${nf0.format(freePct)}%). Convé mantenir almenys un 15-20% lliure perquè Windows vagi àgil.`,
        actions: [{ label: 'Neteja brossa', act: 'go:junk' }, { label: 'Fitxers grans', act: 'go:large' }] });
    }
  }

  // Memòria
  const memPct = (s.memTotal - s.memFree) / s.memTotal * 100;
  if (memPct >= 80) {
    const top = procs && procs.byMem.find(p => !isSys(p.name));
    let text = `Estàs fent servir ${B(fmtBytes(s.memTotal - s.memFree))} de ${fmtBytes(s.memTotal)}. Quan la memòria s'acaba, Windows fa servir el disc i tot va més lent.`;
    if (top) {
      text += ` El que més en gasta ara és ${B(niceName(top.name))} (${fmtBytes(top.mem)}).`;
      if (BROWSERS.has(top.name.toLowerCase()) && top.count >= 8) text += ' Tancar les pestanyes que no facis servir n\'alliberarà força.';
      else text += ' Si no l\'estàs fent servir, tanca\'l.';
    }
    tips.push({ level: memPct >= 90 ? 'critical' : 'warn', icon: 'layers', title: memPct >= 90 ? 'La memòria està al límit' : 'La memòria va justa', text, actions: [taskmgr] });
  }

  // Processador (mitjana dels últims ~15 s, per evitar falses alarmes)
  const recent = hist.slice(-10);
  const avg = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  if (recent.length >= 6 && avg >= 50) {
    const top = procs && procs.byCpu[0];
    let text = `El processador porta una estona al ${B(nf0.format(avg) + '%')} de mitjana.`;
    if (top && top.cpu >= 5) {
      text += ` El responsable principal és ${B(niceName(top.name))} (${nf0.format(top.cpu)}%).`;
      text += isSys(top.name) ? ' És un procés de Windows: normalment acaba sol en uns minuts.' : ' Si no l\'estàs fent servir, tanca\'l per refredar l\'equip i estalviar bateria.';
    }
    tips.push({ level: avg >= 80 ? 'critical' : 'warn', icon: 'cpu', title: avg >= 80 ? 'El processador va a tota màquina' : 'El processador està força ocupat', text, actions: [taskmgr] });
  }

  // Temps sense reiniciar
  const days = Math.floor(s.uptime / 86400);
  if (days >= 7) {
    tips.push({ level: days >= 14 ? 'warn' : 'info', icon: 'refresh', title: `Fa ${days} dies que no reinicies`,
      text: 'Reiniciar allibera memòria i acaba d\'instal·lar actualitzacions. Ull: apagar l\'ordinador no compta, perquè l\'inici ràpid de Windows conserva part de la sessió. Cal triar <b>Reinicia</b>.' });
  }

  // Elements d'inici
  const st = cache.startup;
  if (st) {
    const on = st.filter(x => x.enabled).length;
    if (on >= 8) tips.push({ level: 'info', icon: 'power', title: `${on} programes s'obren en arrencar`,
      text: 'Com més programes s\'obren sols, més triga Windows a estar llest i més memòria ocupen. Desactiva els que no necessitis tenir sempre oberts.',
      actions: [{ label: 'Gestiona l\'inici', act: 'go:startup' }] });
  }

  // Brossa i paperera (si s'ha fet un escaneig)
  if (cache.junk) {
    const junk = cache.junk.filter(c => c.on).reduce((a, c) => a + c.size, 0);
    if (junk >= 1024 ** 3) tips.push({ level: 'info', icon: 'trash', title: `Pots recuperar ${fmtBytes(junk)}`,
      text: 'Hi ha fitxers temporals i memòries cau que es poden esborrar sense que es tanqui cap sessió.', actions: [{ label: 'Neteja brossa', act: 'go:junk' }] });
    const rb = cache.junk.find(c => c.id === 'recycle');
    if (rb && rb.size >= 1024 ** 3) tips.push({ level: 'info', icon: 'trash', title: `La paperera ocupa ${fmtBytes(rb.size)}`,
      text: 'Els fitxers de la paperera continuen ocupant espai. Revisa-la i buida-la si ja no els necessites.', actions: [{ label: 'Obre la paperera', act: 'maint:recyclebin' }] });
  }

  if (!tips.some(t => t.level === 'critical' || t.level === 'warn')) {
    tips.push({ level: 'ok', icon: 'check', title: 'El sistema va bé', text: `Processador al ${nf0.format(avg)}%, memòria al ${nf0.format(memPct)}%. Ara mateix no cal fer res.` });
  }
  return tips.sort((a, b) => SEV[a.level] - SEV[b.level]).slice(0, 5);
}

/* ================================================================== */
/* Manteniment                                                         */
/* ================================================================== */
const MAINT = [
  { id: 'dns', icon: 'dns', name: 'Buida la memòria cau DNS', desc: 'Ajuda quan algunes webs no carreguen o han canviat d\'adreça.', c: ['#5aaeff', '#6a5cff'] },
  { id: 'explorer', icon: 'explorer', name: 'Reinicia l\'Explorador', desc: 'Soluciona la barra de tasques o l\'escriptori penjats. Es tancaran les finestres de carpetes.', c: ['#ffb23a', '#ff5a5f'], confirm: true },
  { id: 'cleanmgr', icon: 'storage', name: 'Liberador d\'espai de Windows', desc: 'Obre l\'eina clàssica de Windows per a netejes més profundes del sistema.', c: ['#3fe6a8', '#15a0cc'] },
  { id: 'storage', icon: 'sparkles', name: 'Assistent d\'emmagatzematge', desc: 'Configura Windows perquè netegi automàticament fitxers temporals.', c: ['#c07bff', '#ff5fb7'] },
  { id: 'recyclebin', icon: 'trash', name: 'Obre la paperera', desc: 'Revisa el que has eliminat abans de buidar-la.', c: ['#4be3ff', '#3a7bff'] },
  { id: 'apps', icon: 'box', name: 'Aplicacions de Windows', desc: 'Obre la configuració d\'aplicacions, incloses les de Microsoft Store.', c: ['#ffd84a', '#ff8a3d'] },
];
const maint = {
  render(el) {
    el.innerHTML = `<div class="head"><div><h2>Petites tasques que posen el PC a to</h2><div class="big">Manteniment</div></div></div>
      <div class="scroll"><div class="cards">${MAINT.map(m => `
        <div class="card" style="--c1:${m.c[0]};--c2:${m.c[1]}"><div class="ci">${icon(m.icon, 22)}</div><h3>${m.name}</h3><p>${m.desc}</p><div class="foot"><button class="btn sm" data-m="${m.id}">Executa</button></div></div>`).join('')}
      </div></div>`;
    $$('[data-m]', el).forEach(b => b.onclick = async () => {
      const m = MAINT.find(x => x.id === b.dataset.m);
      if (m.confirm && !(await confirmBox({ title: m.name + '?', body: m.desc, ok: 'Reinicia', glyph: m.icon }))) return;
      b.disabled = true;
      try { toast(await api.maint(m.id)); } catch (e) { toast('No s\'ha pogut executar: ' + (e.message || ''), true); }
      b.disabled = false;
    });
  },
};

/* ================================================================== */
/* Navegació                                                           */
/* ================================================================== */
const VIEWS = { smart, junk: junkView, large, apps: appsView, startup: startupView, monitor, maint };

function buildNav() {
  let html = '', g;
  for (const m of MODULES) {
    if (m.group !== g) { g = m.group; if (g) html += `<div class="nav-group">${g}</div>`; }
    const t = THEMES[m.id];
    html += `<div class="nav-item" data-id="${m.id}"><div class="chip" style="--c1:${t.a1};--c2:${t.a2}">${icon(m.icon, 15, 2)}</div><span>${m.name}</span><span class="badge" id="badge-${m.id}"></span></div>`;
  }
  $('#nav').innerHTML = html;
  $$('.nav-item').forEach(n => n.onclick = () => go(n.dataset.id));
  $('#bg').innerHTML = Object.entries(THEMES).map(([k, t]) =>
    `<div class="layer" data-t="${k}" style="background:radial-gradient(1100px 760px at 78% 10%, ${t.g1}b0, transparent 62%), radial-gradient(900px 700px at 10% 108%, ${t.g2}a0, transparent 60%), linear-gradient(155deg, ${t.b1}, ${t.b2})"></div>`).join('');
}

function refreshBadges() {
  const set = (id, v) => { const b = $('#badge-' + id); if (b) b.textContent = v ?? ''; };
  set('junk', cache.junk ? fmtBytes(cache.junk.filter(c => c.on).reduce((s, c) => s + c.size, 0)) : '');
  set('apps', cache.apps ? cache.apps.length : '');
  set('startup', cache.startup ? cache.startup.filter(s => s.enabled).length : '');
}

async function updateDisk() {
  try {
    const s = await api.stats();
    const c = s.drives.find(d => d.letter === 'C') || s.drives[0];
    if (!c) return;
    $('#sidefoot').innerHTML = `<div class="lbl"><span>Disc ${c.letter}:</span><span><b>${fmtBytes(c.free)}</b> lliures</span></div><div class="bar"><i style="width:${(c.total - c.free) / c.total * 100}%"></i></div>`;
  } catch { }
}

function go(id) {
  if (current && VIEWS[current].leave) VIEWS[current].leave();
  current = id;
  const t = THEMES[id];
  document.documentElement.style.setProperty('--a1', t.a1);
  document.documentElement.style.setProperty('--a2', t.a2);
  $$('#bg .layer').forEach(l => l.classList.toggle('on', l.dataset.t === id));
  $$('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.id === id));
  const v = document.createElement('div'); v.className = 'view';
  $('#view').replaceChildren(v);
  VIEWS[id].render(v);
}

buildNav();
go('smart');
updateDisk();
