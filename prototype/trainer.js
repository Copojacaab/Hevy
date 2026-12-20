// Interfaccia del trainer: panoramica, clienti, schede, esercizi ed editor.
// Mostra solo fatti (date, conteggi, carichi): niente avvisi, colori di allarme o ordinamenti per urgenza.
const NAV = [['home', 'Panoramica', 'home'], ['clients', 'Clienti', 'people'], ['templates', 'Schede', 'sheet'], ['exercises', 'Esercizi', 'list']];

const sortByName = clients => [...clients].sort((a, b) => a.name.localeCompare(b.name));
/** Scadenza della scheda come dato, senza commenti. */
function describeExpiry(c) {
  const p = getPlan(c), next = listNextPlans(c)[0];
  if (p) return `${countDays(Date.now(), p.end) < 0 ? 'Scaduta' : 'Scade'} il ${fmtDate(p.end)}`;
  return next ? `Inizia il ${fmtDate(next.start)}` : 'Nessuna scheda';
}

/** Pagina da mostrare: chi cambia account non deve restare su dati che non può vedere. */
function pickPage() {
  const { page, clientId } = state.ui;
  if (['team', 'trainer'].includes(page) && !isMaster()) return 'home';
  if (page === 'client' && !canSeeClient(findClient(clientId))) return 'clients';
  if (page === 'editor' && (!state.draft || (state.draft.clientId && !canSeeClient(findClient(state.draft.clientId))))) return 'clients';
  return page;
}

function renderTrainer() {
  const page = pickPage();
  const me = getMe();
  const nav = isMaster() ? [['team', 'Palestra', 'team'], ...NAV] : NAV;
  const current = { client: 'clients', trainer: 'team', exercise: 'exercises', editor: state.draft?.mode === 'template' ? 'templates' : 'clients' }[page] || page;
  const pages = { home: renderHome, clients: renderClients, client: renderClientPage, templates: renderTemplates, exercises: renderExercises, exercise: renderExercisePage, editor: renderEditor, team: renderTeam, trainer: renderTrainerPage };
  return `<div class="shell"><nav class="side" aria-label="Sezioni trainer">${nav.map(([id, label, ic]) => `<button data-act="go" data-page="${id}"${id === current ? ' aria-current="page"' : ''}>${icon(ic)}<span>${label}</span></button>`).join('')}
    <button class="me" data-act="choose-account" aria-label="Cambia account, ora ${esc(me.name)}">${avatar(me)}<span><b>${esc(me.name)}</b><small>${isMaster() ? 'Master' : 'Trainer'}</small></span>${icon('swap')}</button></nav>
    <div class="page" data-scroll="${me.id}${page}${state.ui.clientId || ''}${state.ui.exerciseId || ''}">${pages[page]()}</div></div>`;
}

function renderHome() {
  const clients = listVisibleClients();
  const live = clients.filter(c => state.active[c.id]);
  const feed = clients.flatMap(c => c.workouts.slice(-3).map(w => ({ c, w }))).sort((a, b) => b.w.at - a.w.at).slice(0, 8);
  return `<h1>Panoramica</h1>
    ${live.map(c => `<p class="live"><i></i><span><b>${esc(c.name)}</b> si sta allenando ora: ${esc(state.active[c.id].name)}</span></p>`).join('')}
    <h2>Durata delle schede</h2>${clients.length ? renderTimeline(clients) : '<p class="empty">Nessun cliente.</p>'}
    <h2>Ultimi allenamenti</h2>
    <div class="rows">${feed.map(({ c, w }) => `<div class="row">${avatar(c)}<button class="name" data-act="open-client" data-id="${c.id}"><b>${esc(c.name)}</b><small>${esc(w.name)}${renderCoach(c)}</small></button><span class="cell">${fmtAgo(w.at)}</span><span class="facts">${w.min} min, ${countSets(w)} serie, ${fmtNum(sumVolume(w), 0)} kg</span></div>`).join('') || '<p class="empty">Nessun allenamento registrato.</p>'}</div>`;
}

// Al master serve sapere chi segue il cliente; al trainer no, sono tutti suoi.
const renderCoach = c => (isMaster() ? `, con ${esc(getFirstName(findStaff(c.trainerId)))}` : '');

function renderTimeline(clients) {
  const from = addDays(startOfDay(), -56), span = 98;
  const pos = ms => Math.min(100, Math.max(0, countDays(from, ms) / span * 100));
  const today = pos(Date.now());
  const rows = clients.map(c => ({ c, plans: [getPlan(c), ...listNextPlans(c)].filter(Boolean) })).sort((a, b) => (a.plans.at(-1)?.end ?? Infinity) - (b.plans.at(-1)?.end ?? Infinity));
  return `<div class="timeline"><div class="axis"><span></span><div><em style="left:${today}%">Oggi</em></div></div>
    ${rows.map(({ c, plans }) => {
      const end = plans.at(-1)?.end, right = end ? pos(end) : 0;
      // La data di una scheda appena finita finirebbe sulla linea di oggi: si scrive subito dopo.
      const labelAt = right < today && right > today - 12 && end ? today : right;
      return `<button data-act="open-client" data-id="${c.id}"><span>${esc(c.name)}</span><div>${plans.map(p => `<i style="left:${pos(p.start)}%;width:${Math.max(pos(p.end) - pos(p.start), 1)}%"></i>`).join('')}<small style="left:${labelAt}%">${end ? fmtDate(end) : 'Nessuna scheda'}</small><u style="left:${today}%"></u></div></button>`; }).join('')}</div>`;
}

const FILTERS = [['all', 'Tutti'], ['active', 'Scheda attiva'], ['expired', 'Scheda scaduta'], ['none', 'Senza scheda']];
const SORTS = [['name', 'Nome'], ['end', 'Scadenza scheda'], ['last', 'Ultimo allenamento']];
function listFilteredClients() {
  const { clientQuery = '', filter: f = 'all', sort } = state.ui;
  const q = clientQuery.trim().toLowerCase(), t = isMaster() && state.ui.trainerFilter;
  const list = sortByName(listVisibleClients()).filter(c => (!t || c.trainerId === t) && c.name.toLowerCase().includes(q) && (f === 'all' || getPlanState(c) === f || (f === 'none' && getPlanState(c) === 'next')));
  if (sort === 'end') list.sort((a, b) => (getPlan(a)?.end ?? Infinity) - (getPlan(b)?.end ?? Infinity));
  if (sort === 'last') list.sort((a, b) => (b.workouts.at(-1)?.at ?? 0) - (a.workouts.at(-1)?.at ?? 0));
  return list;
}
function renderClientRows() {
  return listFilteredClients().map(c => { const last = c.workouts.at(-1);
    return `<div class="row">${avatar(c)}<button class="name" data-act="open-client" data-id="${c.id}"><b>${esc(c.name)}</b><small>${esc(getPlan(c)?.name || 'Nessuna scheda in corso')}${renderCoach(c)}</small></button>
      <span class="cell">${describeExpiry(c)}</span><span class="facts">${last ? `Ultimo allenamento ${fmtAgo(last.at)}` : 'Nessun allenamento'}</span></div>`; }).join('') || '<p class="empty">Nessun cliente con questi criteri.</p>';
}
function renderClients() {
  return `<div class="head"><h1>Clienti</h1><button class="btn" data-act="add-client">${icon('plus')}Nuovo cliente</button></div>
    <div class="controls"><input id="client-query" type="search" data-field="clientQuery" placeholder="Cerca un cliente" aria-label="Cerca un cliente" value="${esc(state.ui.clientQuery)}">${isMaster() ? `<select id="trainer-filter" data-field="trainerFilter" aria-label="Trainer">${options([['', 'Tutti i trainer'], ...listTrainers().map(t => [t.id, t.name])], state.ui.trainerFilter || '')}</select>` : ''}
    <label>Ordina per<select id="client-sort" data-field="clientSort">${options(SORTS, state.ui.sort || 'name')}</select></label></div>
    <div class="seg">${FILTERS.map(([v, l]) => `<button data-act="filter" data-v="${v}" aria-pressed="${v === (state.ui.filter || 'all')}">${l}</button>`).join('')}</div>
    <div class="rows" id="client-rows">${renderClientRows()}</div>`;
}

function renderPlanDays(plan) {
  return `<div class="days">${plan.days.map(d => `<div><h3>${esc(d.name)}</h3><ul>${d.items.map(i => `<li><span>${esc(findExercise(i.ex)?.name)}</span><span>${i.sets} × ${esc(i.reps)}${i.kg ? `, ${fmtNum(i.kg)} kg` : ''}</span></li>`).join('')}</ul></div>`).join('')}</div>`;
}

function renderPlanCard(c, p, isNext) {
  const progress = Math.min(100, Math.max(0, countDays(p.start, Date.now()) / Math.max(countDays(p.start, p.end), 1) * 100));
  return `<section class="card"><div class="head"><div><h2>${esc(p.name)}</h2><p class="facts">${isNext ? 'Programmata' : 'In corso'}, dal ${fmtDate(p.start)} al ${fmtDate(p.end)}. Preparata da ${esc(getAuthor(p)?.name)}</p></div><div class="actions">${isNext ? `<button class="btn soft" data-act="drop-plan" data-id="${c.id}" data-plan="${p.id}">Elimina</button>` : ''}<button class="btn soft" data-act="edit-plan" data-id="${c.id}" data-plan="${p.id}">Modifica</button></div></div>${isNext ? '' : `<div class="meter"><i style="width:${progress}%"></i></div>`}${renderPlanDays(p)}</section>`;
}
/** Elenco delle schede passate, apribili una per una; lo usano trainer e cliente. */
function renderPastPlans(c) {
  return listPastPlans(c).map(p => `<details><summary><b>${esc(p.name)}</b><span>${fmtDate(p.start)} – ${fmtDate(p.end)}</span></summary><p class="facts">Preparata da ${esc(getAuthor(p)?.name)}, ${plural(listPlanWorkouts(c, p).length, 'allenamento svolto', 'allenamenti svolti')}</p>${p.days.length ? renderPlanDays(p) : '<p class="empty">Esercizi non disponibili per questa scheda.</p>'}</details>`).join('');
}

function renderClientPage() {
  const c = findClient(state.ui.clientId);
  const p = getPlan(c), next = listNextPlans(c), last = c.workouts.at(-1), past = renderPastPlans(c);
  const done = c.workouts.filter(w => w.at >= addDays(startOfDay(), -28)).length;
  return `<button class="back" data-act="go" data-page="clients">${icon('left')}Clienti</button>
    <div class="head"><h1>${esc(c.name)}</h1><button class="btn" data-act="new-plan" data-id="${c.id}">${icon('plus')}Nuova scheda</button></div>
    <p class="pills">${pill(c.goal)}</p>
    ${isMaster() ? `<label class="followed">Seguito da ${renderTrainerSelect(c)}</label>` : ''}
    ${last ? `<dl class="stats"><div><dt>Ultimo allenamento</dt><dd>${fmtAgo(last.at)}</dd></div><div><dt>Ultime 4 settimane</dt><dd>${plural(done, 'allenamento', 'allenamenti')}</dd></div><div><dt>Durata media</dt><dd>${fmtNum(c.workouts.reduce((t, w) => t + w.min, 0) / c.workouts.length, 0)} min</dd></div></dl>` : ''}
    ${p ? renderPlanCard(c, p, false) : '<p class="empty">Nessuna scheda in corso.</p>'}${next.map(x => renderPlanCard(c, x, true)).join('')}
    <section class="card"><h2>Progressi</h2>${renderProgress(c, 'trainer')}</section>
    ${last ? `<section class="card"><h2>Allenamenti recenti</h2>${c.workouts.slice(-5).reverse().map(w => `<details><summary><b>${esc(w.name)}</b><span>${fmtDate(w.at)}, ${w.min} min, ${fmtNum(sumVolume(w), 0)} kg</span></summary>${renderWorkout(w)}</details>`).join('')}</section>` : ''}
    ${past ? `<section class="card"><h2>Schede passate</h2>${past}</section>` : ''}`;
}

function renderTemplateCard(t, isMine) {
  return `<section class="card"><div class="head"><h2>${esc(t.name)}</h2><div class="actions"><button class="btn soft" data-act="copy-template" data-id="${t.id}">${isMine ? 'Duplica' : 'Copia tra le mie'}</button>${isMine ? `<button class="btn soft" data-act="edit-template" data-id="${t.id}">Modifica</button><button class="btn" data-act="use-template" data-id="${t.id}">Assegna</button>` : ''}</div></div><p class="facts">${plural(t.weeks, 'settimana', 'settimane')}, ${plural(t.days.length, 'giorno', 'giorni')}</p>${renderPlanDays(t)}</section>`;
}
function renderTemplates() {
  return `<div class="head"><h1>Le mie schede</h1><button class="btn" data-act="new-template">${icon('plus')}Nuova scheda</button></div>
    ${listTemplatesOf(state.ui.me).map(t => renderTemplateCard(t, true)).join('') || '<p class="empty">Crea la tua prima scheda: potrai assegnarla a più clienti.</p>'}`;
}

/** Postazione di un esercizio: campo modificabile per il master, testo per i trainer. */
function renderSpot(e, id) {
  if (!canEditExercises()) return `<span class="cell">${esc(e.spot)}</span>`;
  return `<label class="spot">Postazione <input id="${esc(id)}" data-field="spot" data-ex="${esc(e.id)}" value="${esc(e.spot)}" placeholder="Non indicata"></label>`;
}
function renderCatalog() {
  const q = (state.ui.exQuery || '').toLowerCase(), m = state.ui.exMuscle || '';
  return state.exercises.filter(e => (!m || e.muscle === m) && `${e.name} ${e.spot}`.toLowerCase().includes(q))
    .map(e => `<div class="row">${gearIcon(e)}<button class="name" data-act="open-exercise" data-ex="${esc(e.id)}"><b>${esc(e.name)}</b><small>${esc(e.muscle)}, ${GEAR[e.gear].toLowerCase()}</small></button>${renderSpot(e, `spot-${e.id}`)}</div>`).join('') || '<p class="empty">Nessun esercizio trovato.</p>';
}
const muscleOptions = value => options([['', 'Tutti i muscoli'], ...MUSCLES.map(m => [m, m])], value);
function renderExercises() {
  return `<div class="head"><h1>Esercizi</h1>${canEditExercises() ? `<button class="btn" data-act="add-exercise">${icon('plus')}Nuovo esercizio</button>` : ''}</div>
    <p class="lead">La postazione è quella che il cliente legge sulla scheda, così trova subito la macchina in sala.${canEditExercises() ? '' : ' Il catalogo è gestito dal master.'}</p>
    <div class="controls"><input id="ex-query" type="search" data-field="exQuery" placeholder="Cerca un esercizio" aria-label="Cerca un esercizio" value="${esc(state.ui.exQuery)}"><select id="ex-muscle" data-field="exMuscle" aria-label="Muscolo">${muscleOptions(state.ui.exMuscle || '')}</select></div>
    <div class="rows" id="catalog">${renderCatalog()}</div>`;
}

function renderExercisePage() {
  const e = findExercise(state.ui.exerciseId);
  return `<button class="back" data-act="go" data-page="exercises">${icon('left')}Esercizi</button>
    <h1>${esc(e.name)}</h1><p class="pills">${pill(e.muscle)}${pill(GEAR[e.gear])}</p>
    <div class="guide"><section><h2>Video</h2>${renderVideo(e)}</section>
    <section><h2>Spiegazione</h2>${canEditExercises() ? `<textarea id="ex-description" data-field="description" data-ex="${esc(e.id)}" rows="8" aria-label="Spiegazione" placeholder="Descrizione dell'esercizio da inserire">${esc(e.description)}</textarea>
    ${renderSpot(e, 'spot-page')}` : `<p>${esc(e.description || 'Spiegazione non ancora disponibile.')}</p>${e.spot ? `<p class="facts">Postazione: ${esc(e.spot)}</p>` : ''}`}</section></div>
    <p class="lead">Il cliente apre video e spiegazione toccando il nome dell'esercizio durante l'allenamento.</p>`;
}

// --- Editor ---------------------------------------------------------------

function openDraft(mode, source, clientId = null) {
  const plan = clone(source);
  const start = mode === 'edit' ? plan.start : startOfDay();
  // Una scheda nuova ha giorni nuovi: altrimenti lo storico della vecchia sposterebbe il prossimo allenamento.
  if (mode === 'new') plan.days.forEach(d => { d.id = makeId(); });
  state.draft = { mode, clientId, ownerId: plan.ownerId, by: plan.by, id: plan.id, name: plan.name, weeks: plan.weeks, start, end: mode === 'edit' ? plan.end : addDays(start, plan.weeks * 7), days: plan.days, dayIdx: 0, query: '', muscle: '' };
  closeModal();
  goTo('editor');
}
function goTo(page, clientId = state.ui.clientId) {
  Object.assign(state.ui, { page, clientId });
  renderAll();
}

function renderEditorItem(i, n, count, client) {
  const ex = findExercise(i.ex);
  const prev = client ? findPrevious(client, i.ex) : [];
  const field = (key, label, cls = '') => `<label class="${cls}">${label}<input id="it-${n}-${key}" data-field="item" data-n="${n}" data-key="${key}" value="${esc(key === 'kg' ? fmtInput(i.kg) : i[key])}" ${key === 'note' || key === 'reps' ? '' : 'inputmode="decimal"'} ${key === 'kg' ? 'placeholder="–"' : ''}></label>`;
  return `<li class="item"><div class="item-head">${gearIcon(ex)}<span class="name"><b>${esc(ex?.name)}</b><small>${esc(ex?.spot || GEAR[ex?.gear])}${prev.length ? `. Ultima volta: ${prev.map(s => s.kg ? `${fmtNum(s.kg)}×${s.reps}` : s.reps).join(', ')}` : ''}</small></span>
    <button class="ic" data-act="move-item" data-n="${n}" data-by="-1" aria-label="Sposta su"${n ? '' : ' disabled'}>${icon('up')}</button><button class="ic" data-act="move-item" data-n="${n}" data-by="1" aria-label="Sposta giù"${n < count - 1 ? '' : ' disabled'}>${icon('down')}</button><button class="ic" data-act="drop-item" data-n="${n}" aria-label="Togli esercizio">${icon('trash')}</button></div>
    <div class="fields">${field('sets', 'Serie')}${field('reps', 'Ripetizioni')}${field('kg', 'Kg')}${field('rest_s', 'Recupero (s)')}${field('note', 'Nota per il cliente', 'grow')}</div></li>`;
}

function renderBalance() {
  const sets = new Map();
  state.draft.days.forEach(d => d.items.forEach(i => { const m = findExercise(i.ex)?.muscle; sets.set(m, (sets.get(m) || 0) + parseNum(i.sets)); }));
  return renderMuscleBars(sets);
}
function renderMuscleBars(sets) {
  const rows = [...sets].filter(r => r[1]).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...rows.map(r => r[1]), 1);
  return rows.map(([m, n]) => `<div class="bar-row"><span>${m}</span><div><i style="width:${n / max * 100}%"></i></div><b>${n}</b></div>`).join('') || '<p class="empty">Aggiungi esercizi per vedere la distribuzione.</p>';
}

const toInputDate = ms => { const d = new Date(ms); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const describeSpan = d => (d.end > d.start ? `Dura ${plural(countWeeks(d.start, d.end), 'settimana', 'settimane')}` : 'La scadenza deve venire dopo l\'inizio');

function renderEditor() {
  const d = state.draft;
  const client = d.clientId && findClient(d.clientId);
  const cur = d.days[d.dayIdx];
  const save = d.mode === 'template' ? 'Salva scheda' : d.mode === 'edit' ? 'Salva modifiche' : `Assegna a ${client.name.split(' ')[0]}`;
  return `<button class="back" data-act="close-editor">${icon('left')}${client ? esc(client.name) : 'Le mie schede'}</button>
    <div class="head"><h1>${d.mode === 'template' ? 'Scheda' : d.mode === 'edit' ? 'Modifica scheda' : `Nuova scheda per ${esc(client.name)}`}</h1><button class="btn" data-act="save-draft">${save}</button></div>
    <div class="fields top"><label class="grow">Nome<input id="d-name" data-field="draft" data-key="name" value="${esc(d.name)}"></label>${client ? `<label>Inizio<input id="d-start" type="date" data-field="draftDate" data-key="start" value="${toInputDate(d.start)}"></label><label>Scadenza<input id="d-end" type="date" data-field="draftDate" data-key="end" value="${toInputDate(d.end)}"></label>` : `<label>Durata (settimane)<input id="d-weeks" data-field="draft" data-key="weeks" inputmode="numeric" value="${esc(d.weeks)}"></label>`}</div>
    ${client ? `<div class="spans"><span class="facts" id="d-span">${describeSpan(d)}</span><div class="seg">${[4, 6, 8, 12].map(n => `<button data-act="set-span" data-n="${n}">${n} settimane</button>`).join('')}</div></div>` : ''}
    <div class="editor"><div><div class="tabs">${d.days.map((x, i) => `<button data-act="day" data-i="${i}" aria-pressed="${i === d.dayIdx}">${esc(x.name)}</button>`).join('')}<button data-act="add-day">${icon('plus')}Giorno</button></div>
      <div class="day-head"><label class="grow">Nome del giorno<input id="d-day" data-field="dayName" value="${esc(cur.name)}"></label><button class="btn soft" data-act="copy-day">Duplica</button>${d.days.length > 1 ? '<button class="btn soft" data-act="drop-day">Elimina</button>' : ''}</div>
      <ol class="items">${cur.items.map((i, n) => renderEditorItem(i, n, cur.items.length, client)).join('')}</ol>${cur.items.length ? '' : '<p class="empty">Giorno vuoto. Cerca un esercizio e premi Invio per aggiungerlo.</p>'}</div>
      <aside><h2>Aggiungi esercizio</h2><input id="d-query" type="search" data-field="draftQuery" placeholder="Cerca, poi Invio" aria-label="Cerca un esercizio" value="${esc(d.query)}"><select id="d-muscle" data-field="draftMuscle" aria-label="Muscolo">${muscleOptions(d.muscle)}</select>
      <div class="picker" id="d-list">${renderExerciseList(d.query, d.muscle, 'add-item')}</div><h2>Serie per muscolo nella scheda</h2><div id="balance">${renderBalance()}</div></aside></div>`;
}

const trainerActions = {
  go: d => goTo(d.page),
  'open-client': d => goTo('client', d.id),
  filter: d => { state.ui.filter = d.v; renderAll(); },
  metric: d => { state.ui[d.scope + 'Metric'] = d.v; renderAll(); },
  'new-plan': d => {
    const c = findClient(d.id);
    openModal(`<h2>Nuova scheda</h2><p>Da dove vuoi partire?</p><div class="choices">
      ${getPlan(c) ? `<button data-act="from-current" data-id="${c.id}"><b>Scheda attuale</b><small>${esc(getPlan(c).name)}, con gli ultimi carichi usati</small></button>` : ''}
      ${listTemplatesOf(state.ui.me).map(t => `<button data-act="from-template" data-id="${c.id}" data-tpl="${t.id}"><b>${esc(t.name)}</b><small>${t.days.length} giorni, ${t.weeks} settimane</small></button>`).join('')}
      <button data-act="from-blank" data-id="${c.id}"><b>Scheda vuota</b><small>Parti da zero</small></button></div><button class="btn soft" data-act="close">Annulla</button>`);
  },
  'from-current': d => { const c = findClient(d.id); openDraft('new', fillLoads(c, { ...getPlan(c), weeks: countWeeks(getPlan(c).start, getPlan(c).end) }), c.id); },
  'from-template': d => openDraft('new', fillLoads(findClient(d.id), state.templates.find(t => t.id === d.tpl)), d.id),
  'from-blank': d => openDraft('new', { name: 'Nuova scheda', weeks: 8, days: [day('Giorno A', [])] }, d.id),
  'edit-plan': d => openDraft('edit', findClient(d.id).plans.find(p => p.id === d.plan), d.id),
  'drop-plan': d => { const c = findClient(d.id), before = c.plans; c.plans = before.filter(p => p.id !== d.plan); renderAll(); showToast('Scheda programmata eliminata', () => { c.plans = before; renderAll(); }); },
  'set-span': d => { const x = state.draft; x.end = addDays(x.start, d.n * 7); renderAll(); },
  'open-exercise': d => { state.ui.exerciseId = d.ex; goTo('exercise'); },
  'new-template': () => openDraft('template', { id: makeId(), ownerId: state.ui.me, name: 'Nuova scheda', weeks: 8, days: [day('Giorno A', [])] }),
  'edit-template': d => openDraft('template', state.templates.find(t => t.id === d.id)),
  'copy-template': d => { const t = state.templates.find(x => x.id === d.id); state.templates.push(copyTemplate(t, state.ui.me, t.ownerId === state.ui.me ? `${t.name} (copia)` : t.name)); renderAll(); showToast('Copiata in fondo alle tue schede'); },
  'use-template': d => openModal(`<h2>A chi la assegni?</h2><div class="choices">${sortByName(listVisibleClients()).map(c => `<button data-act="from-template" data-id="${c.id}" data-tpl="${d.id}"><b>${esc(c.name)}</b><small>${describeExpiry(c)}</small></button>`).join('')}</div><button class="btn soft" data-act="close">Annulla</button>`),
  day: d => { state.draft.dayIdx = Number(d.i); renderAll(); },
  'add-day': () => { const x = state.draft; x.days.push(day(`Giorno ${String.fromCharCode(65 + x.days.length)}`, [])); x.dayIdx = x.days.length - 1; renderAll(); },
  'copy-day': () => { const x = state.draft, c = clone(x.days[x.dayIdx]); x.days.push({ ...c, id: makeId(), name: `${c.name} 2` }); x.dayIdx = x.days.length - 1; renderAll(); },
  'drop-day': () => withUndo('Giorno eliminato', x => { x.days.splice(x.dayIdx, 1); x.dayIdx = Math.max(0, x.dayIdx - 1); }),
  'drop-item': d => withUndo('Esercizio tolto', x => x.days[x.dayIdx].items.splice(Number(d.n), 1)),
  'move-item': d => { const l = state.draft.days[state.draft.dayIdx].items, n = Number(d.n); l.splice(n + Number(d.by), 0, l.splice(n, 1)[0]); renderAll(); },
  'add-item': d => addDraftItem(d.ex),
  'close-editor': () => goTo(state.draft.mode === 'template' ? 'templates' : 'client', state.draft.clientId || state.ui.clientId),
  'save-draft': saveDraft,
  'add-client': () => openModal(`<form data-form="client"><h2>Nuovo cliente</h2><label>Nome e cognome<input id="nc-name" required autofocus autocomplete="off"></label><label>Obiettivo<input id="nc-goal" placeholder="Forza, massa, ripresa" autocomplete="off"></label>${isMaster() ? `<label>Trainer<select id="nc-trainer">${trainerOptions('')}</select></label>` : ''}<div class="actions"><button type="button" class="btn soft" data-act="close">Annulla</button><button class="btn">Aggiungi</button></div></form>`),
  'add-exercise': () => openModal(`<form data-form="exercise"><h2>Nuovo esercizio</h2><label>Nome<input id="ne-name" required autofocus autocomplete="off"></label><label>Muscolo<select id="ne-muscle">${options(MUSCLES.map(m => [m, m]), '')}</select></label><label>Attrezzo<select id="ne-gear">${options(Object.entries(GEAR), 'machine')}</select></label><label>Postazione in sala<input id="ne-spot" placeholder="Macchina 7" autocomplete="off"></label><div class="actions"><button type="button" class="btn soft" data-act="close">Annulla</button><button class="btn">Aggiungi</button></div></form>`),
};

/** Copia una scheda mettendo come carico l'ultimo davvero usato dal cliente, se c'è. */
function fillLoads(client, source) {
  const plan = clone(source);
  plan.days.forEach(d => d.items.forEach(i => { const kg = Math.max(0, ...findPrevious(client, i.ex).map(s => s.kg)); if (kg) i.kg = kg; }));
  return plan;
}
function withUndo(text, change) {
  const before = clone(state.draft);
  change(state.draft);
  renderAll();
  showToast(text, () => { state.draft = before; renderAll(); });
}
function addDraftItem(ex) {
  const d = state.draft;
  const client = d.clientId && findClient(d.clientId);
  const kg = client ? Math.max(0, ...findPrevious(client, ex).map(s => s.kg)) : 0;
  d.days[d.dayIdx].items.push(item(ex, 3, '10', kg || '', 90));
  d.query = '';
  renderAll();
  // Il cursore torna nella ricerca: si inseriscono più esercizi di fila senza mouse.
  $('#d-query').focus();
}

function saveDraft() {
  const d = state.draft;
  const weeks = d.mode === 'template' ? Math.round(parseNum(d.weeks)) : countWeeks(d.start, d.end);
  if (!d.name.trim() || !weeks) return showToast('Servono un nome e la durata');
  if (d.mode !== 'template' && d.end <= d.start) return showToast('La scadenza deve venire dopo l\'inizio');
  const emptyDay = d.days.find(x => !x.items.length);
  if (emptyDay) return showToast(`"${emptyDay.name}" non ha esercizi`);
  const days = clone(d.days);
  for (const x of days) for (const i of x.items) {
    Object.assign(i, { sets: Math.round(parseNum(i.sets)), kg: parseNum(i.kg) || '', rest_s: Math.round(parseNum(i.rest_s)) });
    if (!i.sets || !parseReps(i.reps, 0)) return showToast(`Controlla serie e ripetizioni di ${findExercise(i.ex).name}`);
  }
  const plan = { id: d.id || makeId(), name: d.name.trim(), weeks, days };
  if (d.mode === 'template') {
    const at = state.templates.findIndex(t => t.id === d.id);
    plan.ownerId = d.ownerId;
    if (at < 0) state.templates.push(plan); else state.templates[at] = plan;
    state.draft = null;
    goTo('templates');
    return showToast('Scheda salvata');
  }
  const c = findClient(d.clientId);
  if (d.mode === 'new') assignPlan(c, { ...plan, id: makeId(), start: d.start, end: d.end, by: state.ui.me });
  else updatePlan(c, { ...plan, start: d.start, end: d.end, by: d.by });
  state.draft = null;
  goTo('client', c.id);
  const name = getFirstName(c);
  showToast(d.start > Date.now() ? `Scheda programmata, inizia il ${fmtDate(d.start)}` : `Scheda aggiornata sul telefono di ${name}`);
}

/** Assegna una scheda nuova; se vale da subito, quella in corso passa tra le schede passate. */
function assignPlan(c, plan) {
  const current = getPlan(c);
  if (current && plan.start <= Date.now()) current.archivedAt = Date.now();
  c.plans.push(plan);
}

// Conta solo ciò che il cliente esegue: una nota o un recupero corretti non creano una nuova versione.
const getWorkload = p => JSON.stringify(p.days.map(d => [d.name, d.items.map(i => [i.ex, Number(i.sets), String(i.reps), parseNum(i.kg)])]));
/**
 * Modifica una scheda esistente. Se il cliente l'ha già usata e cambia il lavoro da svolgere,
 * la versione precedente resta consultabile tra le schede passate.
 */
function updatePlan(c, plan) {
  const at = c.plans.findIndex(p => p.id === plan.id), old = c.plans[at];
  const isUsed = listPlanWorkouts(c, old).length > 0;
  const next = { ...plan, ...(old.versionAt && { versionAt: old.versionAt }) };
  if (isUsed && getWorkload(old) !== getWorkload(plan)) {
    next.versionAt = Date.now();
    c.plans.splice(at, 1, { ...old, id: makeId(), archivedAt: Date.now() }, next);
  } else c.plans[at] = next;
}

const trainerFields = {
  clientQuery: el => { state.ui.clientQuery = el.value; $('#client-rows').innerHTML = renderClientRows(); },
  exQuery: el => { state.ui.exQuery = el.value; $('#catalog').innerHTML = renderCatalog(); },
  exMuscle: el => { state.ui.exMuscle = el.value; $('#catalog').innerHTML = renderCatalog(); },
  spot: el => { findExercise(el.dataset.ex).spot = el.value; },
  trainerEx: el => { state.ui.trainerEx = el.value; renderAll(); },
  draft: el => {
    const { key } = el.dataset;
    state.draft[key] = key === 'weeks' ? parseNum(el.value) : el.value;
  },
  draftDate: el => {
    if (!el.value) return;
    const [y, m, g] = el.value.split('-').map(Number);
    state.draft[el.dataset.key] = new Date(y, m - 1, g).getTime();
    $('#d-span').textContent = describeSpan(state.draft);
  },
  clientSort: el => { state.ui.sort = el.value; $('#client-rows').innerHTML = renderClientRows(); },
  description: el => { findExercise(el.dataset.ex).description = el.value; },
  dayName: el => { state.draft.days[state.draft.dayIdx].name = el.value; $('.tabs [aria-pressed=true]').textContent = el.value; },
  item: el => { state.draft.days[state.draft.dayIdx].items[el.dataset.n][el.dataset.key] = el.value; $('#balance').innerHTML = renderBalance(); },
  draftQuery: el => { state.draft.query = el.value; refreshDraftList(); },
  draftMuscle: el => { state.draft.muscle = el.value; refreshDraftList(); },
};
function refreshDraftList() {
  $('#d-list').innerHTML = renderExerciseList(state.draft.query, state.draft.muscle, 'add-item');
}

const trainerForms = {
  client: () => {
    const c = { id: makeId(), name: $('#nc-name').value.trim(), goal: $('#nc-goal').value.trim() || 'Da definire', trainerId: $('#nc-trainer')?.value || state.ui.me, plans: [], routines: [], workouts: [] };
    if (!c.name) return;
    state.clients.push(c);
    closeModal();
    goTo('client', c.id);
  },
  exercise: () => {
    const name = $('#ne-name').value.trim();
    if (!name) return;
    state.exercises.unshift({ id: makeId(), name, muscle: $('#ne-muscle').value, gear: $('#ne-gear').value, spot: $('#ne-spot').value.trim(), ...buildGuide() });
    closeModal();
    renderAll();
  },
};
