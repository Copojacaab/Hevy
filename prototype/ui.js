// Stato dell'applicazione e componenti usati da entrambe le interfacce.
const STORE_KEY = 'ghisa-prototype-v1';
let state = null;
let saveTimer = 0;

const $ = (sel, root = document) => root.querySelector(sel);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fmtNum = (n, digits = 1) => Number(n).toLocaleString('it-IT', { maximumFractionDigits: digits });
// Nei campi serve la virgola ma non il separatore delle migliaia, che parseNum leggerebbe come decimale.
const fmtInput = n => String(n).replace('.', ',');
const fmtDate = (ms, opts = { day: 'numeric', month: 'short' }) => new Date(ms).toLocaleDateString('it-IT', opts);
const fmtClock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const findExercise = id => state.exercises.find(e => e.id === id);
const findClient = id => state.clients.find(c => c.id === id);
const initials = name => name.split(' ').map(p => p[0]).slice(0, 2).join('');
const parseNum = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : 0; };

function fmtAgo(ms) {
  const n = countDays(ms, Date.now());
  return n === 0 ? 'oggi' : n === 1 ? 'ieri' : `${n} giorni fa`;
}

function writeStore() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('State not persisted', err);
  }
}
// Ritardato: si salva a ogni tasto e lo stato contiene tutto lo storico.
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(writeStore, 250);
}
function readStore() {
  try {
    return migrateState(JSON.parse(localStorage.getItem(STORE_KEY)));
  } catch (err) {
    console.warn('Stored state not readable', err);
    return null;
  }
}

const GEAR_PATHS = {
  barbell: '<path d="M2 12h20M6 6v12M18 6v12M3.500 9v6M20.500 9v6"/>',
  dumbbell: '<path d="M8 12h8M8 7v10M16 7v10M5 9v6M19 9v6"/>',
  machine: '<path d="M5 21V3h14v18M5 8h14M9 12h6M9 15h6M9 18h6M12 8v4"/>',
  cable: '<path d="M4 3h16M12 3v9"/><circle cx="12" cy="5" r="2"/><path d="m12 12-5 7h10z"/>',
  body: '<circle cx="12" cy="5" r="2.500"/><path d="M4 10h16M12 10v5M12 15l-4 6M12 15l4 6"/>',
};
const ICONS = {
  home: '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18" cy="16" r="3"/>',
  people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2.300.800 3.500 2.700 3.500 5.500"/>',
  sheet: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  list: '<path d="M2 12h20M6 6v12M18 6v12"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chart: '<path d="M4 4v16h16M8 15l4-5 3 3 5-7"/>',
  up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>', left: '<path d="m15 5-7 7 7 7"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', check: '<path d="m5 12.500 4.500 4.500L19 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
  team: '<path d="M4 21V9l8-5 8 5v12M4 21h16M9 21v-6h6v6"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.500v.5"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="m10 8.500 5.500 3.500-5.500 3.500z"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  cup: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.500 5M17 6h3c0 3-1 5-3.500 5M12 14v4M8 20h8"/>',
};
const svg = (body, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const icon = name => svg(ICONS[name]);
const gearIcon = ex => `<span class="gear">${svg(GEAR_PATHS[ex?.gear] || GEAR_PATHS.machine)}</span>`;
const avatar = c => `<span class="avatar">${esc(initials(c.name))}</span>`;
const pill = text => `<span class="pill">${esc(text)}</span>`;
const options = (rows, value) => rows.map(([v, l]) => `<option value="${esc(v)}"${v === value ? ' selected' : ''}>${esc(l)}</option>`).join('');

let toastTimer = 0;
let toastAction = null;
/** Messaggio temporaneo, con azione facoltativa (di solito "Annulla"). */
function showToast(text, action = null) {
  const el = $('#toast');
  toastAction = action;
  el.innerHTML = `<span>${esc(text)}</span>${action ? '<button data-act="undo">Annulla</button>' : ''}`;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 5000);
}

let modalOpener = null;
function openModal(html, cls = '', host = document.body) {
  const el = $('#modal');
  host.append(el);
  modalOpener = document.activeElement;
  el.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
  el.hidden = false;
  (el.querySelector('[autofocus]') || el.firstElementChild).focus();
}
function closeModal() {
  $('#modal').hidden = true;
  $('#modal').innerHTML = '';
  if (modalOpener?.isConnected) modalOpener.focus();
}

/** Elenco esercizi filtrato; chi la usa decide l'azione al clic. */
function renderExerciseList(query, muscle, act) {
  const q = query.trim().toLowerCase();
  const rows = state.exercises.filter(e => (!muscle || e.muscle === muscle) && `${e.name} ${e.muscle} ${GEAR[e.gear]} ${e.spot}`.toLowerCase().includes(q));
  if (!rows.length) return '<p class="empty">Nessun esercizio trovato.</p>';
  return rows.map(e => `<button class="ex-row" data-act="${act}" data-ex="${esc(e.id)}">${gearIcon(e)}<span><b>${esc(e.name)}</b><small>${esc([e.muscle, e.spot || GEAR[e.gear]].join(', '))}</small></span>${icon('plus')}</button>`).join('');
}

/** Spazio del video di un esercizio: finché non c'è un file mostra il riquadro vuoto. */
function renderVideo(ex) {
  if (ex.videoUrl) return `<video class="video" controls playsinline src="${esc(ex.videoUrl)}"></video>`;
  return `<div class="video">${icon('play')}<span>Video dell'esecuzione non ancora disponibile</span></div>`;
}

const chartData = new Map();
/** Segnaposto di un grafico a linea, disegnato da drawCharts quando la larghezza è nota. */
function renderChart(id, points, unit) {
  chartData.set(id, { points, unit });
  if (points.length < 2) return '<p class="empty">Servono almeno due allenamenti per vedere un andamento.</p>';
  return `<svg class="chart" data-chart="${id}" role="img" aria-label="Da ${fmtNum(points[0].y)} a ${fmtNum(points.at(-1).y)} ${unit}"></svg>`;
}
function drawChart(el) {
  const { points, unit } = chartData.get(el.dataset.chart);
  const w = el.clientWidth, h = el.clientHeight;
  if (!w) return;
  const pad = { l: 38, r: 48, t: 14, b: 26 };
  const ys = points.map(p => p.y);
  const span = Math.max(Math.max(...ys) - Math.min(...ys), 4);
  const rough = span / 3;
  const step = [1, 2, 2.5, 5, 10, 20, 25, 50, 100].find(s => s >= rough) || 200;
  const lo = Math.max(0, Math.floor((Math.min(...ys) - span * 0.1) / step) * step);
  const hi = Math.ceil((Math.max(...ys) + span * 0.1) / step) * step;
  const t0 = points[0].at, t1 = points.at(-1).at;
  const x = t => pad.l + (t - t0) / (t1 - t0 || 1) * (w - pad.l - pad.r);
  const y = v => h - pad.b - (v - lo) / (hi - lo || 1) * (h - pad.t - pad.b);
  let out = '';
  for (let v = lo; v <= hi + 1e-6; v += step) out += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${fmtNum(v)}</text>`;
  out += `<text x="${pad.l}" y="${h - 6}">${fmtDate(t0)}</text><text x="${w - pad.r}" y="${h - 6}" text-anchor="end">${fmtDate(t1)}</text>`;
  out += `<path d="${points.map((p, i) => `${i ? 'L' : 'M'}${x(p.at).toFixed(1)} ${y(p.y).toFixed(1)}`).join('')}" class="line"/>`;
  const end = points.at(-1);
  out += `<line class="cross" y1="${pad.t}" y2="${h - pad.b}" visibility="hidden"/><circle class="dot" r="5" cx="${x(end.at)}" cy="${y(end.y)}"/><text class="end" x="${x(end.at) + 10}" y="${y(end.y) + 4}">${fmtNum(end.y)}</text>`;
  el.innerHTML = out;
  el.onpointermove = e => {
    const px = e.clientX - el.getBoundingClientRect().left;
    const p = points.reduce((a, b) => Math.abs(x(b.at) - px) < Math.abs(x(a.at) - px) ? b : a);
    const cross = $('.cross', el);
    cross.setAttribute('x1', x(p.at)); cross.setAttribute('x2', x(p.at)); cross.setAttribute('visibility', 'visible');
    $('.dot', el).setAttribute('cx', x(p.at)); $('.dot', el).setAttribute('cy', y(p.y));
    const tip = $('#tip');
    tip.textContent = `${fmtNum(p.y)} ${unit}, ${fmtDate(p.at)}`;
    tip.hidden = false;
    tip.style.left = `${Math.min(Math.max(e.clientX, 70), innerWidth - 70)}px`;
    tip.style.top = `${el.getBoundingClientRect().top + y(p.y) - 12}px`;
  };
  el.onpointerleave = () => { $('#tip').hidden = true; drawChart(el); };
}
const chartObserver = new ResizeObserver(entries => entries.forEach(e => drawChart(e.target)));
function drawCharts() {
  chartObserver.disconnect();
  document.querySelectorAll('[data-chart]').forEach(el => chartObserver.observe(el));
}

/** Esercizi presenti nello storico, dal più allenato. */
function listTrained(client) {
  const count = new Map();
  client.workouts.forEach(w => w.items.forEach(i => count.set(i.ex, (count.get(i.ex) || 0) + 1)));
  return [...count].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

const METRICS = [['kg', 'Carico massimo'], ['max', '1RM stimato']];
/** Scelta dell'esercizio e grafico dell'andamento: identico per trainer e cliente. */
function renderProgress(client, scope) {
  const trained = listTrained(client);
  if (!trained.length) return '<p class="empty">Ancora nessun allenamento registrato.</p>';
  const ui = state.ui;
  const ex = trained.includes(ui[scope + 'Ex']) ? ui[scope + 'Ex'] : trained[0];
  const points = listProgress(client, ex);
  const hasLoad = points.some(p => p.kg > 0);
  const metric = hasLoad ? ui[scope + 'Metric'] || 'kg' : 'reps';
  const unit = hasLoad ? 'kg' : 'rip.';
  const gain = points.at(-1)[metric] - points[0][metric];
  return `<div class="controls"><label>Esercizio <select id="${scope}-ex" data-field="${scope}Ex">${options(trained.map(id => [id, findExercise(id).name]), ex)}</select></label>
    ${hasLoad ? `<div class="seg">${METRICS.map(([v, l]) => `<button data-act="metric" data-scope="${scope}" data-v="${v}" aria-pressed="${v === metric}">${l}</button>`).join('')}</div>` : ''}</div>
    <p class="figure"><b>${fmtNum(points.at(-1)[metric])} ${unit}</b> <span>${gain > 0 ? '+' : ''}${fmtNum(gain)} ${unit} dal ${fmtDate(points[0].at)}</span></p>
    ${renderChart(scope, points.map(p => ({ at: p.at, y: p[metric] })), unit)}`;
}

function renderWorkout(w) {
  return w.items.map(i => `<div class="done-ex">${gearIcon(findExercise(i.ex))}<span><b>${esc(findExercise(i.ex)?.name)}</b><small>${i.sets.map(s => `${s.kg ? `${fmtNum(s.kg)} kg × ` : ''}${s.reps}${s.kg ? '' : ' rip.'}${s.type === 'N' ? '' : ` (${SET_TYPES[s.type]})`}`).join(' · ')}</small></span></div>`).join('');
}
const SET_TYPES = { N: 'Normale', W: 'Riscaldamento', D: 'Drop set', F: 'Cedimento' };
