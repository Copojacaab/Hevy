// Avvio, navigazione tra le viste ed eventi.
const VIEWS = { trainer: 'trainer', cliente: 'cliente', affiancati: 'insieme' };
const ACTIONS = { ...trainerActions, ...teamActions, ...clientActions, ...summaryActions, close: closeModal, undo: () => { $('#toast').hidden = true; toastAction?.(); } };
const FORMS = { ...trainerForms, ...teamForms };
const FIELDS = { ...trainerFields, ...teamFields, ...clientFields };

/** Ridisegna le due interfacce conservando scorrimento e fuoco. */
function renderAll() {
  const scroll = new Map([...document.querySelectorAll('[data-scroll]')].map(el => [el.dataset.scroll, el.scrollTop]));
  const focused = document.activeElement;
  const focusId = focused?.id;
  const focusKey = focused?.dataset?.act && JSON.stringify(focused.dataset);
  $('#trainer').innerHTML = renderTrainer();
  $('#client').innerHTML = renderClient();
  $('#who-select').innerHTML = options(state.clients.map(c => [c.id, c.name]), state.ui.who);
  document.body.dataset.view = state.ui.view;
  document.querySelectorAll('#bar [data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === state.ui.view));
  document.querySelectorAll('[data-scroll]').forEach(el => { el.scrollTop = scroll.get(el.dataset.scroll) || 0; });
  if (focused && !focused.isConnected) {
    const again = (focusId && document.getElementById(focusId)) || (focusKey && [...document.querySelectorAll('[data-act]')].find(b => JSON.stringify(b.dataset) === focusKey));
    again?.focus({ preventScroll: true });
  }
  drawCharts();
  tick();
  save();
}

function setView(view) {
  state.ui.view = view;
  closeModal();
  renderAll();
}
function readHash() {
  const view = VIEWS[location.hash.slice(1)];
  if (view && view !== state.ui.view) setView(view);
}

function start(saved) {
  state = migrateState(saved) || readStore() || buildSeed();
  const view = VIEWS[location.hash.slice(1)];
  if (view) state.ui.view = view;
  // Un telefono mostra una sola interfaccia per volta.
  if (state.ui.view === 'insieme' && innerWidth < 1100) state.ui.view = 'trainer';
  renderAll();
}

document.addEventListener('click', e => {
  const view = e.target.closest('#bar [data-view]');
  if (view) {
    history.replaceState(null, '', `#${Object.keys(VIEWS).find(k => VIEWS[k] === view.dataset.view)}`);
    return setView(view.dataset.view);
  }
  if (e.target.id === 'modal') return closeModal();
  const el = e.target.closest('[data-act]');
  if (!el) return;
  ACTIONS[el.dataset.act](el.dataset);
  save();
});
document.addEventListener('input', e => {
  const handler = FIELDS[e.target.dataset.field];
  if (!handler) return;
  handler(e.target);
  save();
});
document.addEventListener('submit', e => {
  e.preventDefault();
  FORMS[e.target.dataset.form]?.(e.target);
  save();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
  if (e.key === 'Enter' && e.target.id === 'd-query' && state.draft.query.trim()) {
    const first = $('#d-list [data-ex]');
    if (first) addDraftItem(first.dataset.ex);
  }
});
$('#who-select').addEventListener('change', e => { state.ui.who = e.target.value; state.routine = null; closeModal(); renderAll(); });
$('#reset').addEventListener('click', () => {
  const before = state;
  const { view, me } = state.ui;
  state = buildSeed();
  state.ui.view = view;
  if (findStaff(me)) Object.assign(state.ui, { me, page: findStaff(me).role === 'master' ? 'team' : 'home' });
  closeModal();
  renderAll();
  showToast('Dati di esempio ripristinati', () => { state = before; renderAll(); });
});
addEventListener('hashchange', readHash);
addEventListener('pagehide', () => { if (state) writeStore(); });
setInterval(() => { if (state) tick(); }, 500);

window.claude?.hot?.snapshot?.(() => state);
if (window.claude?.hot?.ready) window.claude.hot.ready(start);
else start(window.claude?.hot?.data);
