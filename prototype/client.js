// Interfaccia del cliente: allenamento in corso, storico e progressi.
const TABS = [['train', 'Allenati', 'list'], ['history', 'Storico', 'clock'], ['progress', 'Progressi', 'chart']];
const getWho = () => findClient(state.ui.who);
const getActive = () => state.active[state.ui.who];
const openPhoneModal = html => openModal(html, '', $('#device'));

function renderClient() {
  const c = getWho(), w = getActive();
  if (state.routine?.clientId === c.id) return renderRoutine();
  if (w?.isOpen) return renderActive(c, w);
  if (state.summary?.clientId === c.id) return renderSummary(c);
  const { tab } = state.ui;
  const body = { train: renderTrain, history: renderHistory, progress: renderClientProgress, past: renderPast }[tab](c);
  return `<div class="screen" data-scroll="${tab}${c.id}">${body}</div>
    ${w ? `<button class="resume" data-act="resume"><span><b>${esc(w.name)}</b><small>Allenamento in corso</small></span><span data-clock>${fmtClock((Date.now() - w.startedAt) / 1000)}</span></button>` : ''}
    <nav class="tabbar" aria-label="Sezioni cliente">${TABS.map(([id, l, ic]) => `<button data-act="tab" data-tab="${id}"${id === tab || (id === 'train' && tab === 'past') ? ' aria-current="page"' : ''}>${icon(ic)}${l}</button>`).join('')}</nav>`;
}

const listNames = d => d.items.map(i => findExercise(i.ex)?.name).join(', ');
function renderTrain(c) {
  const p = getPlan(c), next = pickNextDay(c), coming = listNextPlans(c), past = listPastPlans(c);
  const coach = esc(getFirstName(findStaff(c.trainerId)));
  const weeks = p && countWeeks(p.start, p.end);
  const week = p && Math.min(weeks, Math.floor(countDays(p.start, Date.now()) / 7) + 1);
  return `<h1>Ciao ${esc(getFirstName(c))}</h1>
    ${p ? `<section class="hero"><p>${esc(p.name)}, settimana ${week} di ${weeks}</p><h2>${esc(next.name)}</h2><p>${esc(listNames(next))}</p><button class="btn" data-act="start" data-day="${next.id}">Inizia allenamento</button></section>
    <div><h2>La tua scheda</h2><p class="facts">Preparata da ${esc(getAuthor(p)?.name)}, ${countDays(Date.now(), p.end) < 0 ? 'scaduta il' : 'valida fino al'} ${fmtDate(p.end)}</p></div>${p.days.map(d => renderDayCard(d, d.id)).join('')}`
    : coming.length ? '' : `<p class="empty">La tua scheda non è ancora pronta. Comparirà qui appena ${coach} la assegna.</p>`}
    ${coming.map(x => `<details class="card"><summary><b>${esc(x.name)}</b><span>Inizia il ${fmtDate(x.start)}</span></summary>${renderPlanDays(x)}</details>`).join('')}
    ${past.length ? `<button class="link-row" data-act="tab" data-tab="past"><span><b>Schede passate</b><small>${plural(past.length, 'scheda', 'schede')}</small></span>${icon('right')}</button>` : ''}
    <div class="head"><h2>Le mie schede</h2><button class="link" data-act="new-routine">Nuova</button></div>
    ${c.routines.map(r => renderDayCard(r.days[0], r.days[0].id, r.id)).join('') || '<p class="empty">Crea una scheda tua per gli allenamenti extra.</p>'}
    <button class="btn soft full" data-act="start-empty">${icon('plus')}Allenamento libero</button>`;
}
function renderPast(c) {
  return `<button class="back" data-act="tab" data-tab="train">${icon('left')}Allenati</button><h1>Schede passate</h1><section class="card">${renderPastPlans(c) || '<p class="empty">Nessuna scheda passata.</p>'}</section>`;
}
function renderDayCard(d, dayId, routineId = '') {
  return `<div class="day-card"><div><b>${esc(d.name)}</b><small>${esc(listNames(d))}</small></div>${routineId ? `<button class="ic" data-act="edit-routine" data-id="${routineId}" aria-label="Modifica ${esc(d.name)}">${icon('sheet')}</button>` : ''}<button class="btn soft" data-act="start" data-day="${dayId}">Inizia</button></div>`;
}

function renderHistory(c) {
  const thisWeek = addDays(startOfDay(), -((new Date().getDay() + 6) % 7));
  const weeks = Array.from({ length: 8 }, (_, i) => { const from = addDays(thisWeek, (i - 7) * 7), to = addDays(from, 7); return { from, n: c.workouts.filter(w => w.at >= from && w.at < to).length }; });
  const max = Math.max(...weeks.map(w => w.n), 1);
  return `<h1>Storico</h1>${c.workouts.length ? `<section class="card"><h2>Allenamenti a settimana</h2><div class="weeks">${weeks.map(w => `<div><b>${w.n}</b><i style="height:${w.n / max * 72}px"></i><small>${fmtDate(w.from, { day: 'numeric', month: 'numeric' })}</small></div>`).join('')}</div></section>` : '<p class="empty">Qui troverai gli allenamenti completati.</p>'}
    ${c.workouts.slice(-12).reverse().map(w => `<details class="card"${w.id === state.ui.openWorkout ? ' open' : ''}><summary><b>${esc(w.name)}</b><span>${fmtDate(w.at, { weekday: 'short', day: 'numeric', month: 'short' })}</span><span class="trio"><span><small>Durata</small>${w.min} min</span><span><small>Volume</small>${fmtNum(sumVolume(w), 0)} kg</span><span><small>Serie</small>${countSets(w)}</span></span></summary>${renderWorkout(w)}</details>`).join('')}
    ${c.workouts.length > 12 ? `<p class="facts">Ultimi 12 di ${c.workouts.length} allenamenti.</p>` : ''}`;
}

function renderClientProgress(c) {
  const sets = new Map();
  c.workouts.filter(w => w.at > Date.now() - 28 * DAY_MS).forEach(w => w.items.forEach(i => { const m = findExercise(i.ex)?.muscle; sets.set(m, (sets.get(m) || 0) + i.sets.filter(isWorkSet).length); }));
  const records = listTrained(c).map(ex => { const pts = listProgress(c, ex); return { ex, best: pts.reduce((a, b) => b.kg > a.kg || (b.kg === a.kg && b.reps > a.reps) ? b : a) }; });
  return `<h1>Progressi</h1><section class="card">${renderProgress(c, 'client')}</section>
    ${records.length ? `<section class="card"><h2>Record personali</h2><ul class="past">${records.slice(0, 8).map(r => `<li><b>${esc(findExercise(r.ex)?.name)}</b><span>${r.best.kg ? `${fmtNum(r.best.kg)} kg` : `${r.best.reps} rip.`}<small>${fmtDate(r.best.at)}</small></span></li>`).join('')}</ul></section>
    <section class="card"><h2>Serie per muscolo, 4 settimane</h2>${renderMuscleBars(sets)}</section>` : ''}`;
}

// --- Allenamento in corso ---------------------------------------------------

const buildActiveItem = (i, isPlanned) => ({ ex: i.ex, note: i.note || '', rest_s: parseNum(i.rest_s) || 90, target: isPlanned ? `${i.sets} × ${i.reps}${i.kg ? `, ${fmtNum(i.kg)} kg` : ''}` : '',
  sets: Array.from({ length: i.sets }, (_, s) => ({ kg: '', reps: '', goalKg: i.kg || '', goalReps: parseReps(i.reps, s) || '', type: 'N', isDone: false })) });
function startWorkout(name, dayId, items) {
  if (getActive()) return showToast('Hai già un allenamento in corso');
  state.active[state.ui.who] = { name, dayId, startedAt: Date.now(), items: items.map(i => buildActiveItem(i, true)), restEnd: 0, restTotal_s: 0, isOpen: true };
  renderAll();
}
function sumActive(w) {
  const done = w.items.flatMap(i => i.sets).filter(s => s.isDone && isWorkSet(s));
  return { sets: done.length, volume: done.reduce((t, s) => t + s.kg * s.reps, 0) };
}

function renderActive(c, w) {
  const total = sumActive(w);
  return `<div class="work-head"><button class="ic" data-act="minimize" aria-label="Riduci">${icon('down')}</button><b>${esc(w.name)}</b><button class="btn" data-act="finish">Fine</button></div>
    <div class="trio strip"><span><small>Durata</small><span data-clock>${fmtClock((Date.now() - w.startedAt) / 1000)}</span></span><span><small>Volume</small>${fmtNum(total.volume, 0)} kg</span><span><small>Serie</small>${total.sets}</span></div>
    <div class="screen" data-scroll="active${c.id}">${w.items.map((i, n) => renderActiveItem(c, i, n)).join('') || '<p class="empty">Aggiungi il primo esercizio.</p>'}
      <button class="btn full" data-act="pick">${icon('plus')}Aggiungi esercizio</button><button class="btn danger full" data-act="ask-discard">Annulla allenamento</button></div>
    ${w.restEnd > Date.now() ? `<div class="rest"><i id="rest-fill"></i><button data-act="rest" data-by="-15">−15</button><b id="rest-left"></b><button data-act="rest" data-by="15">+15</button><button data-act="skip-rest">Salta</button></div>` : ''}`;
}
const SET_MARK = { W: 'R', D: 'D', F: 'C' };
function renderActiveItem(c, i, n) {
  const ex = findExercise(i.ex), prev = findPrevious(c, i.ex), hasLoad = ex.gear !== 'body';
  let count = 0;
  return `<section class="work"><div class="item-head">${gearIcon(ex)}<button class="name" data-act="ex-info" data-ex="${esc(ex.id)}" aria-label="${esc(ex.name)}, come si esegue"><b>${esc(ex.name)}${icon('info')}</b><small>${esc([ex.spot, i.target, `recupero ${fmtClock(i.rest_s)}`].filter(Boolean).join(' · '))}</small></button><button class="ic" data-act="drop-work" data-n="${n}" aria-label="Togli ${esc(ex.name)}">${icon('close')}</button></div>
    ${i.note ? `<p class="coach-note">${esc(i.note)}</p>` : ''}
    <div class="sets${hasLoad ? '' : ' free'}"><div class="set-head"><span>Serie</span><span>Precedente</span>${hasLoad ? '<span>Kg</span>' : ''}<span>Rip.</span><span></span></div>
    ${i.sets.map((s, k) => { const p = prev[k]; if (s.type === 'N') count++;
      return `<div class="set${s.isDone ? ' done' : ''}"><button data-act="set-type" data-n="${n}" data-k="${k}" class="type ${s.type}" aria-label="Serie ${k + 1}, ${SET_TYPES[s.type]}">${SET_MARK[s.type] || count}</button><span>${p ? p.kg ? `${fmtNum(p.kg)} × ${p.reps}` : p.reps : '–'}</span>
      ${hasLoad ? `<input id="s-${n}-${k}-kg" data-field="set" data-n="${n}" data-k="${k}" data-key="kg" inputmode="decimal" aria-label="Kg" value="${esc(fmtInput(s.kg))}" placeholder="${esc(fmtInput(s.goalKg || p?.kg || 0))}">` : ''}<input id="s-${n}-${k}-reps" data-field="set" data-n="${n}" data-k="${k}" data-key="reps" inputmode="numeric" aria-label="Ripetizioni" value="${esc(s.reps)}" placeholder="${esc(s.goalReps || p?.reps || 0)}">
      <button class="tick" data-act="tick" data-n="${n}" data-k="${k}" aria-pressed="${s.isDone}" aria-label="Serie completata">${icon('check')}</button>${s.record ? `<em>${icon('cup')}Record: ${esc(s.record)}</em>` : ''}</div>`; }).join('')}</div>
    <button class="btn soft full" data-act="add-set" data-n="${n}">${icon('plus')}Aggiungi serie</button></section>`;
}

/** Confronta la serie con lo storico e con le serie già fatte oggi; senza storico non c'è record. */
function findRecord(c, i, s) {
  if (!isWorkSet(s)) return '';
  const past = listProgress(c, i.ex);
  if (!past.length) return '';
  const today = i.sets.filter(x => x !== s && x.isDone && isWorkSet(x));
  const top = key => Math.max(...past.map(p => p[key]));
  if (!s.kg) return s.reps > Math.max(top('reps'), ...today.map(x => x.reps)) ? `${s.reps} ripetizioni` : '';
  if (s.kg > Math.max(top('kg'), ...today.map(x => x.kg))) return `${fmtNum(s.kg)} kg`;
  return estimateMax(s) > Math.max(top('max'), ...today.map(estimateMax)) + 0.01 ? `1RM stimato ${fmtNum(estimateMax(s))} kg` : '';
}

function listDone(w) {
  return w.items.map(i => ({ ex: i.ex, sets: i.sets.filter(s => s.isDone).map(({ kg, reps, type }) => ({ kg, reps, type })) })).filter(i => i.sets.length);
}
function finishWorkout() {
  const c = getWho(), w = getActive();
  // Un record per esercizio: più serie migliorate sullo stesso esercizio valgono come una sola notizia.
  const records = w.items.flatMap(i => { const s = i.sets.findLast(x => x.isDone && x.record); return s ? [`${findExercise(i.ex).name}, ${s.kg ? `${fmtNum(s.kg)} kg × ${s.reps}` : `${s.reps} ripetizioni`}`] : []; });
  const workout = { id: makeId(), name: w.name, dayId: w.dayId, at: w.startedAt, min: Math.max(1, Math.round((Date.now() - w.startedAt) / 6e4)), items: listDone(w) };
  c.workouts.push(workout);
  delete state.active[c.id];
  state.summary = { clientId: c.id, workoutId: workout.id, records };
  // Un messaggio rimasto aperto coprirebbe i pulsanti del riepilogo.
  $('#toast').hidden = true;
  renderAll();
}

// --- Schede create dal cliente ----------------------------------------------

function renderRoutine() {
  const r = state.routine;
  const field = (i, n, key, label) => `<label>${label}<input id="r-${n}-${key}" data-field="routineItem" data-n="${n}" data-key="${key}" value="${key === 'kg' ? esc(fmtInput(i.kg)) : esc(i[key])}"${key === 'reps' ? '' : ' inputmode="decimal"'}></label>`;
  return `<div class="work-head"><button class="ic" data-act="close-routine" aria-label="Chiudi">${icon('close')}</button><b>${r.id ? 'Modifica scheda' : 'Nuova scheda'}</b><button class="btn" data-act="store-routine">Salva</button></div>
    <div class="screen" data-scroll="routine"><label class="big">Nome<input id="r-name" data-field="routineName" value="${esc(r.name)}" placeholder="Richiamo spalle"></label>
    ${r.items.map((i, n) => `<section class="work"><div class="item-head">${gearIcon(findExercise(i.ex))}<span class="name"><b>${esc(findExercise(i.ex).name)}</b></span><button class="ic" data-act="drop-routine-item" data-n="${n}" aria-label="Togli">${icon('close')}</button></div><div class="fields">${field(i, n, 'sets', 'Serie')}${field(i, n, 'reps', 'Rip.')}${field(i, n, 'kg', 'Kg')}${field(i, n, 'rest_s', 'Rec. (s)')}</div></section>`).join('')}
    <button class="btn soft full" data-act="pick">${icon('plus')}Aggiungi esercizio</button>${r.id ? '<button class="btn danger full" data-act="delete-routine">Elimina scheda</button>' : ''}</div>`;
}

let pickQuery = '';
let pickMuscle = '';
const clientActions = {
  tab: d => { Object.assign(state.ui, { tab: d.tab, openWorkout: null }); renderAll(); },
  'ex-info': d => { const e = findExercise(d.ex); openPhoneModal(`<h2>${esc(e.name)}</h2><p class="facts">${esc([e.muscle, GEAR[e.gear], e.spot].filter(Boolean).join(', '))}</p>${renderVideo(e)}<h3>Come si esegue</h3><p>${esc(e.description || 'Spiegazione non ancora disponibile.')}</p><button class="btn full" data-act="close">Chiudi</button>`); },
  start: d => {
    const c = getWho();
    const found = [...(getPlan(c)?.days || []), ...c.routines.flatMap(r => r.days)].find(x => x.id === d.day);
    startWorkout(found.name, found.id, found.items);
  },
  'start-empty': () => startWorkout('Allenamento libero', null, []),
  resume: () => { getActive().isOpen = true; renderAll(); },
  minimize: () => { getActive().isOpen = false; renderAll(); },
  tick: d => {
    const c = getWho(), w = getActive(), i = w.items[d.n], s = i.sets[d.k], prev = findPrevious(c, i.ex)[d.k];
    if (s.isDone) Object.assign(s, { isDone: false, record: '' });
    else {
      const reps = parseNum(s.reps === '' ? s.goalReps || prev?.reps : s.reps);
      if (!reps) return showToast('Inserisci le ripetizioni');
      s.reps = Math.round(reps);
      s.kg = findExercise(i.ex).gear === 'body' ? 0 : parseNum(s.kg === '' ? s.goalKg || prev?.kg : s.kg);
      s.record = findRecord(c, i, s);
      s.isDone = true;
      w.restEnd = Date.now() + i.rest_s * 1000;
      w.restTotal_s = i.rest_s;
    }
    renderAll();
  },
  'set-type': d => { const s = getActive().items[d.n].sets[d.k], keys = Object.keys(SET_TYPES); s.type = keys[(keys.indexOf(s.type) + 1) % keys.length]; if (s.isDone) s.record = findRecord(getWho(), getActive().items[d.n], s); renderAll(); showToast(`Serie: ${SET_TYPES[s.type].toLowerCase()}`); },
  'add-set': d => { const l = getActive().items[d.n].sets, last = l.at(-1); l.push({ kg: '', reps: '', goalKg: last?.kg || last?.goalKg || '', goalReps: last?.reps || last?.goalReps || '', type: 'N', isDone: false }); renderAll(); },
  'drop-work': d => { const w = getActive(), [gone] = w.items.splice(Number(d.n), 1); renderAll(); showToast('Esercizio tolto', () => { w.items.splice(Number(d.n), 0, gone); renderAll(); }); },
  rest: d => { const w = getActive(); w.restEnd += Number(d.by) * 1000; w.restTotal_s = Math.max(w.restTotal_s, (w.restEnd - Date.now()) / 1000); tick(); },
  'skip-rest': () => { getActive().restEnd = 0; renderAll(); },
  finish: () => {
    const w = getActive(), open = w.items.flatMap(i => i.sets).filter(s => !s.isDone).length;
    if (!listDone(w).length) return showToast('Completa almeno una serie');
    if (!open) return finishWorkout();
    openPhoneModal(`<h2>Finire l'allenamento?</h2><p>${open === 1 ? 'Una serie non è completata e non verrà salvata.' : `${open} serie non sono completate e non verranno salvate.`}</p><button class="btn full" data-act="finish-now">Finisci e salva</button><button class="btn soft full" data-act="close">Continua</button>`);
  },
  'finish-now': () => { closeModal(); finishWorkout(); },
  'ask-discard': () => openPhoneModal('<h2>Annullare l\'allenamento?</h2><p>Le serie registrate oggi andranno perse.</p><button class="btn danger full" data-act="discard">Annulla allenamento</button><button class="btn soft full" data-act="close">Continua</button>'),
  discard: () => { delete state.active[state.ui.who]; closeModal(); renderAll(); },
  pick: () => {
    pickQuery = ''; pickMuscle = '';
    openPhoneModal(`<h2>Aggiungi esercizio</h2><input id="p-query" type="search" data-field="pickQuery" placeholder="Cerca" aria-label="Cerca un esercizio"><select id="p-muscle" data-field="pickMuscle" aria-label="Muscolo">${muscleOptions('')}</select><div class="picker" id="p-list">${renderExerciseList('', '', 'picked')}</div><button class="btn soft full" data-act="close">Chiudi</button>`);
  },
  picked: d => {
    const kg = findPrevious(getWho(), d.ex)[0]?.kg || '';
    if (state.routine) state.routine.items.push(item(d.ex, 3, '10', kg, 90));
    else getActive().items.push(buildActiveItem(item(d.ex, 3, '10', kg, 90), false));
    closeModal();
    renderAll();
  },
  'new-routine': () => { state.routine = { clientId: state.ui.who, id: null, name: '', items: [] }; renderAll(); },
  'edit-routine': d => { const r = getWho().routines.find(x => x.id === d.id); state.routine = { clientId: state.ui.who, id: r.id, name: r.name, items: clone(r.days[0].items) }; renderAll(); },
  'close-routine': () => { state.routine = null; renderAll(); },
  'delete-routine': () => { const c = getWho(), before = c.routines; c.routines = before.filter(r => r.id !== state.routine.id); state.routine = null; renderAll(); showToast('Scheda eliminata', () => { c.routines = before; renderAll(); }); },
  'store-routine': () => {
    const r = state.routine, c = getWho();
    if (!r.name.trim() || !r.items.length) return showToast('Servono un nome e almeno un esercizio');
    const items = r.items.map(i => ({ ...i, sets: Math.round(parseNum(i.sets)), kg: parseNum(i.kg) || '', rest_s: parseNum(i.rest_s) }));
    if (items.some(i => !i.sets || !parseReps(i.reps, 0))) return showToast('Controlla serie e ripetizioni');
    const stored = { id: r.id || makeId(), name: r.name.trim(), days: [day(r.name.trim(), items)] };
    if (r.id) c.routines[c.routines.findIndex(x => x.id === r.id)] = stored; else c.routines.push(stored);
    state.routine = null;
    renderAll();
    showToast('Scheda salvata');
  },
  'save-routine': d => {
    const w = getWho().workouts.find(x => x.id === d.id);
    state.routine = { clientId: state.ui.who, id: null, name: '', items: w.items.map(i => item(i.ex, i.sets.length, i.sets.map(s => s.reps).join('/'), i.sets[0].kg || '', 90)) };
    state.ui.tab = 'train';
    state.summary = null;
    renderAll();
  },
};

const clientFields = {
  set: el => {
    const i = getActive().items[el.dataset.n], s = i.sets[el.dataset.k];
    s[el.dataset.key] = el.value === '' ? '' : parseNum(el.value);
    // Correggere una serie già fatta la riapre: altrimenti resterebbero volume e record vecchi.
    if (s.isDone) { Object.assign(s, { isDone: false, record: '' }); const row = el.closest('.set'); row.classList.remove('done'); row.querySelector('em')?.remove(); row.querySelector('.tick').setAttribute('aria-pressed', 'false'); }
  },
  clientEx: el => { state.ui.clientEx = el.value; renderAll(); },
  pickQuery: el => { pickQuery = el.value; $('#p-list').innerHTML = renderExerciseList(pickQuery, pickMuscle, 'picked'); },
  pickMuscle: el => { pickMuscle = el.value; $('#p-list').innerHTML = renderExerciseList(pickQuery, pickMuscle, 'picked'); },
  routineName: el => { state.routine.name = el.value; },
  routineItem: el => { state.routine.items[el.dataset.n][el.dataset.key] = el.value; },
};

/** Aggiorna cronometro e recupero senza ridisegnare la pagina, per non togliere il fuoco ai campi. */
function tick() {
  const w = getActive();
  if (!w) return;
  document.querySelectorAll('[data-clock]').forEach(el => { el.textContent = fmtClock((Date.now() - w.startedAt) / 1000); });
  const left = $('#rest-left');
  if (!left) return;
  const rest = (w.restEnd - Date.now()) / 1000;
  if (rest > 0) { left.textContent = fmtClock(Math.ceil(rest)); $('#rest-fill').style.width = `${rest / w.restTotal_s * 100}%`; return; }
  $('.rest').remove();
  if (w.restEnd) showToast('Recupero finito');
  w.restEnd = 0;
}
