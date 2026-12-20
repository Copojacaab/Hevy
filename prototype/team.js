// Account della palestra: chi vede cosa, e le pagine riservate al master.
const findStaff = id => state.staff.find(s => s.id === id);
const getMe = () => findStaff(state.ui.me);
const isMaster = () => getMe().role === 'master';
const listTrainers = () => state.staff.filter(s => s.role === 'trainer');
const listActiveTrainers = () => listTrainers().filter(s => s.isActive);
const getFirstName = person => person?.name.split(' ')[0] || '';
const trainerOptions = value => options(listActiveTrainers().map(t => [t.id, t.name]), value);

/** Un trainer vede solo i propri clienti, il master quelli di tutti. */
const canSeeClient = c => Boolean(c) && (isMaster() || c.trainerId === state.ui.me);
const listVisibleClients = () => state.clients.filter(canSeeClient);
/** Il catalogo degli esercizi è comune a tutta la palestra: lo modifica solo il master. */
const canEditExercises = isMaster;
/** Ogni account ha la propria raccolta di schede. */
const listTemplatesOf = id => state.templates.filter(t => t.ownerId === id);
const getAuthor = plan => findStaff(plan?.by);
const countPlans = (clients, kind) => clients.filter(c => getPlanState(c) === kind).length;
const describePlans = clients => `Schede attive ${countPlans(clients, 'active')}, scadute ${countPlans(clients, 'expired')}, senza scheda ${countPlans(clients, 'none') + countPlans(clients, 'next')}`;

function renderTeam() {
  const all = state.clients;
  const trainers = listTrainers().sort((a, b) => b.isActive - a.isActive || a.name.localeCompare(b.name));
  const plans = all.flatMap(c => [getPlan(c), ...listNextPlans(c)].filter(Boolean).map(p => ({ c, p }))).sort((a, b) => b.p.start - a.p.start).slice(0, 6);
  return `<div class="head"><h1>La palestra</h1><button class="btn" data-act="add-trainer">${icon('plus')}Nuovo trainer</button></div>
    <dl class="stats"><div><dt>Clienti</dt><dd>${all.length}</dd></div><div><dt>Schede attive</dt><dd>${countPlans(all, 'active')}</dd></div><div><dt>Schede scadute</dt><dd>${countPlans(all, 'expired')}</dd></div><div><dt>Senza scheda</dt><dd>${countPlans(all, 'none') + countPlans(all, 'next')}</dd></div></dl>
    <h2>Trainer</h2>
    <div class="rows">${trainers.map(t => { const own = all.filter(c => c.trainerId === t.id);
      return `<div class="row">${avatar(t)}<button class="name" data-act="open-trainer" data-id="${t.id}"><b>${esc(t.name)}</b><small>${t.isActive ? plural(own.length, 'cliente', 'clienti') : 'Accesso sospeso'}</small></button><span class="cell">${own.length ? describePlans(own) : ''}</span><button class="btn soft" data-act="open-trainer" data-id="${t.id}">Apri</button></div>`; }).join('')}</div>
    <h2>Ultime schede assegnate</h2>
    <div class="rows">${plans.map(({ c, p }) => `<div class="row">${avatar(c)}<button class="name" data-act="open-client" data-id="${c.id}"><b>${esc(c.name)}</b><small>${esc(p.name)}</small></button><span class="cell">Dal ${fmtDate(p.start)} al ${fmtDate(p.end)}</span><span class="facts">${esc(getAuthor(p)?.name)}</span></div>`).join('')}</div>`;
}

function renderTrainerPage() {
  const t = findStaff(state.ui.trainerId);
  const own = sortByName(state.clients.filter(c => c.trainerId === t.id)), templates = listTemplatesOf(t.id);
  return `<button class="back" data-act="go" data-page="team">${icon('left')}La palestra</button>
    <div class="head"><h1>${esc(t.name)}</h1><div class="actions">${t.isActive ? `<button class="btn soft" data-act="ask-suspend" data-id="${t.id}">Sospendi accesso</button>` : `<button class="btn" data-act="resume-trainer" data-id="${t.id}">Riattiva accesso</button>`}</div></div>
    ${t.isActive ? '' : `<p>${pill('Accesso sospeso')}</p>`}
    <h2>${plural(own.length, 'cliente', 'clienti')}</h2>
    ${own.length ? `<p class="lead">Per spostare un cliente scegli un altro trainer: schede e storico lo seguono.</p>
    <div class="rows">${own.map(c => `<div class="row">${avatar(c)}<button class="name" data-act="open-client" data-id="${c.id}"><b>${esc(c.name)}</b><small>${esc(getPlan(c)?.name || 'Nessuna scheda in corso')}</small></button><span class="cell">${describeExpiry(c)}</span>${renderTrainerSelect(c)}</div>`).join('')}</div>` : '<p class="empty">Nessun cliente assegnato. Puoi spostarne uno dalla sua pagina o aggiungerne di nuovi.</p>'}
    <h2>Le sue schede</h2>${templates.map(x => renderTemplateCard(x, false)).join('') || '<p class="empty">Nessuna scheda nella raccolta.</p>'}`;
}
const renderTrainerSelect = c => `<select class="assign" id="assign-${esc(c.id)}" data-field="assign" data-id="${esc(c.id)}" aria-label="Trainer di ${esc(c.name)}">${trainerOptions(c.trainerId)}</select>`;

/** Sposta i clienti a un altro trainer, con possibilità di annullare. */
function moveClients(clients, toId, text) {
  const before = clients.map(c => [c, c.trainerId]);
  clients.forEach(c => { c.trainerId = toId; });
  renderAll();
  showToast(text, () => { before.forEach(([c, id]) => { c.trainerId = id; }); renderAll(); });
}

const teamActions = {
  'open-trainer': d => { state.ui.trainerId = d.id; goTo('trainer'); },
  'choose-account': () => openModal(`<h2>Entra come</h2><p>Nel prodotto finale ognuno accede con le proprie credenziali.</p><div class="choices">${state.staff.filter(s => s.isActive).map(s => `<button data-act="enter-as" data-id="${s.id}"${s.id === state.ui.me ? ' aria-current="true"' : ''}><b>${esc(s.name)}</b><small>${s.role === 'master' ? 'Master, vede tutta la palestra' : `Trainer, ${plural(state.clients.filter(c => c.trainerId === s.id).length, 'cliente', 'clienti')}`}</small></button>`).join('')}</div><button class="btn soft" data-act="close">Annulla</button>`),
  'enter-as': d => {
    Object.assign(state.ui, { me: d.id, clientQuery: '', filter: 'all', trainerFilter: '' });
    closeModal();
    goTo(isMaster() ? 'team' : 'home');
  },
  'add-trainer': () => openModal('<form data-form="trainer"><h2>Nuovo trainer</h2><label>Nome e cognome<input id="nt-name" required autofocus autocomplete="off"></label><div class="actions"><button type="button" class="btn soft" data-act="close">Annulla</button><button class="btn">Aggiungi</button></div></form>'),
  'ask-suspend': d => {
    const t = findStaff(d.id), own = state.clients.filter(c => c.trainerId === t.id), others = listActiveTrainers().filter(x => x.id !== t.id);
    if (own.length && !others.length) return showToast('Serve un altro trainer attivo a cui passare i clienti');
    openModal(`<form data-form="suspend" data-id="${t.id}"><h2>Sospendere l'accesso di ${esc(t.name)}?</h2><p>Non potrà più entrare. Schede e storico dei clienti restano alla palestra.</p>${own.length ? `<label>${own.length === 1 ? 'Il suo cliente passa' : `I suoi ${own.length} clienti passano`} a<select id="suspend-to">${options(others.map(x => [x.id, x.name]), '')}</select></label>` : ''}<div class="actions"><button type="button" class="btn soft" data-act="close">Annulla</button><button class="btn danger">Sospendi</button></div></form>`);
  },
  'resume-trainer': d => { findStaff(d.id).isActive = true; renderAll(); showToast('Accesso riattivato'); },
};
const teamFields = {
  assign: el => { const c = findClient(el.dataset.id); moveClients([c], el.value, `${c.name} ora è con ${findStaff(el.value).name}`); },
  trainerFilter: el => { state.ui.trainerFilter = el.value; $('#client-rows').innerHTML = renderClientRows(); },
};
const teamForms = {
  trainer: () => {
    const name = $('#nt-name').value.trim();
    if (!name) return;
    const t = { id: makeId(), name, role: 'trainer', isActive: true };
    state.staff.push(t);
    state.ui.trainerId = t.id;
    closeModal();
    goTo('trainer');
  },
  suspend: form => {
    const t = findStaff(form.dataset.id), own = state.clients.filter(c => c.trainerId === t.id), toId = $('#suspend-to')?.value;
    const before = own.map(c => [c, c.trainerId]);
    own.forEach(c => { c.trainerId = toId; });
    t.isActive = false;
    closeModal();
    renderAll();
    showToast(`Accesso di ${getFirstName(t)} sospeso`, () => { before.forEach(([c, id]) => { c.trainerId = id; }); t.isActive = true; renderAll(); });
  },
};
