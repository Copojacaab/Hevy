// Dati di esempio e calcoli condivisi dalle due interfacce.
const DAY_MS = 864e5;
const MUSCLES = ['Petto', 'Dorso', 'Spalle', 'Bicipiti', 'Tricipiti', 'Quadricipiti', 'Femorali', 'Glutei', 'Polpacci', 'Addome'];
const GEAR = { barbell: 'Bilanciere', dumbbell: 'Manubri', machine: 'Macchina', cable: 'Cavi', body: 'Corpo libero' };

// Colonne: id, nome, muscolo, attrezzo, postazione in sala, carico di partenza per il seed.
const EXERCISE_SEED = [
  ['bench', 'Panca piana', 'Petto', 'barbell', 'Panca 1-2', 70],
  ['incline', 'Spinte panca inclinata', 'Petto', 'dumbbell', '', 24],
  ['chestpress', 'Chest press', 'Petto', 'machine', 'Macchina 4', 55],
  ['cablefly', 'Croci ai cavi', 'Petto', 'cable', 'Ercolina', 15],
  ['pecdeck', 'Pectoral machine', 'Petto', 'machine', 'Macchina 5', 45],
  ['dips', 'Dip alle parallele', 'Petto', 'body', '', 0],
  ['deadlift', 'Stacco da terra', 'Dorso', 'barbell', 'Pedana', 100],
  ['pullup', 'Trazioni alla sbarra', 'Dorso', 'body', '', 0],
  ['latpull', 'Lat machine avanti', 'Dorso', 'cable', 'Macchina 1', 55],
  ['row', 'Rematore con bilanciere', 'Dorso', 'barbell', 'Pedana', 60],
  ['pulley', 'Pulley basso', 'Dorso', 'cable', 'Macchina 2', 50],
  ['dbrow', 'Rematore con manubrio', 'Dorso', 'dumbbell', '', 26],
  ['ohp', 'Lento avanti', 'Spalle', 'barbell', 'Rack', 40],
  ['dbpress', 'Spinte manubri da seduto', 'Spalle', 'dumbbell', '', 18],
  ['lateral', 'Alzate laterali', 'Spalle', 'dumbbell', '', 8],
  ['facepull', 'Face pull', 'Spalle', 'cable', 'Ercolina', 20],
  ['shoulderpress', 'Shoulder press', 'Spalle', 'machine', 'Macchina 6', 35],
  ['curl', 'Curl con bilanciere EZ', 'Bicipiti', 'barbell', '', 25],
  ['hammer', 'Curl a martello', 'Bicipiti', 'dumbbell', '', 12],
  ['preacher', 'Curl panca Scott', 'Bicipiti', 'barbell', 'Panca Scott', 22.5],
  ['pushdown', 'Push down alla corda', 'Tricipiti', 'cable', 'Ercolina', 22.5],
  ['skull', 'French press', 'Tricipiti', 'barbell', '', 22.5],
  ['squat', 'Squat', 'Quadricipiti', 'barbell', 'Rack', 85],
  ['legpress', 'Pressa 45°', 'Quadricipiti', 'machine', 'Macchina 9', 140],
  ['legext', 'Leg extension', 'Quadricipiti', 'machine', 'Macchina 10', 45],
  ['lunge', 'Affondi con manubri', 'Quadricipiti', 'dumbbell', '', 14],
  ['rdl', 'Stacco rumeno', 'Femorali', 'barbell', 'Pedana', 70],
  ['legcurl', 'Leg curl sdraiato', 'Femorali', 'machine', 'Macchina 11', 35],
  ['hipthrust', 'Hip thrust', 'Glutei', 'barbell', 'Panca 3', 80],
  ['abductor', 'Abductor machine', 'Glutei', 'machine', 'Macchina 12', 50],
  ['calf', 'Calf in piedi', 'Polpacci', 'machine', 'Macchina 13', 60],
  ['seatedcalf', 'Calf da seduto', 'Polpacci', 'machine', 'Macchina 14', 40],
  ['crunch', 'Crunch', 'Addome', 'body', '', 0],
  ['legraise', 'Sollevamento gambe', 'Addome', 'body', '', 0],
  ['cablecrunch', 'Crunch ai cavi', 'Addome', 'cable', 'Ercolina', 30],
];

const makeId = () => Math.random().toString(36).slice(2, 9);
const clone = value => JSON.parse(JSON.stringify(value));

function startOfDay(ms = Date.now()) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
// Passa da setDate e non da una somma di ms: con l'ora legale i giorni non durano tutti 24 ore.
function addDays(ms, n) {
  const d = new Date(ms);
  d.setDate(d.getDate() + n);
  return d.getTime();
}
const countDays = (from, to) => Math.round((startOfDay(to) - startOfDay(from)) / DAY_MS);

const item = (ex, sets, reps, kg, rest_s = 90, note = '') => ({ ex, sets, reps, kg, rest_s, note });
const day = (name, items) => ({ id: makeId(), name, items });

/** Schede modello con carichi vuoti: i carichi si decidono sul singolo cliente. */
function buildTemplates() {
  return [
    { id: 'full', name: 'Full body principianti', weeks: 6, days: [
      day('Giorno A', [item('legpress', 3, '12', '', 90), item('chestpress', 3, '12', '', 90), item('latpull', 3, '12', '', 90), item('lateral', 3, '15', '', 60), item('crunch', 3, '15', '', 45)]),
      day('Giorno B', [item('legext', 3, '12', '', 75), item('pulley', 3, '12', '', 90), item('shoulderpress', 3, '12', '', 90), item('legcurl', 3, '12', '', 75), item('legraise', 3, '12', '', 45)]),
    ] },
    { id: 'ppl', name: 'Spinta, tirata, gambe', weeks: 8, days: [
      day('Spinta', [item('bench', 4, '6-8', '', 150, 'Fermo di un secondo al petto'), item('incline', 3, '8-10', '', 120), item('ohp', 3, '8', '', 120), item('lateral', 3, '12-15', '', 60), item('pushdown', 3, '12', '', 60)]),
      day('Tirata', [item('deadlift', 3, '5', '', 180, 'Schiena neutra, riparti da fermo'), item('latpull', 4, '8-10', '', 120), item('pulley', 3, '10', '', 90), item('facepull', 3, '15', '', 60), item('curl', 3, '10', '', 60)]),
      day('Gambe', [item('squat', 4, '6-8', '', 180), item('rdl', 3, '8-10', '', 120), item('legext', 3, '12/10/8', '', 75), item('legcurl', 3, '12', '', 75), item('calf', 4, '15', '', 45)]),
    ] },
    { id: 'ul', name: 'Parte alta, parte bassa', weeks: 8, days: [
      day('Alta', [item('bench', 4, '8', '', 120), item('row', 4, '8', '', 120), item('dbpress', 3, '10', '', 90), item('hammer', 3, '12', '', 60), item('pushdown', 3, '12', '', 60)]),
      day('Bassa', [item('squat', 4, '8', '', 150), item('legpress', 3, '10', '', 120), item('legcurl', 3, '12', '', 75), item('seatedcalf', 4, '15', '', 45), item('cablecrunch', 3, '15', '', 45)]),
    ] },
    { id: 'glutei', name: 'Glutei e gambe', weeks: 6, days: [
      day('Giorno A', [item('hipthrust', 4, '8-10', '', 120, 'Pausa in alto'), item('legpress', 3, '12', '', 90), item('rdl', 3, '10', '', 90), item('abductor', 3, '15', '', 60)]),
      day('Giorno B', [item('squat', 4, '8', '', 150), item('lunge', 3, '10', '', 90), item('legcurl', 3, '12', '', 75), item('latpull', 3, '12', '', 75)]),
    ] },
  ];
}

const STAFF_SEED = [
  { id: 't0', name: 'Franco Bassi', role: 'master', isActive: true },
  { id: 't1', name: 'Marta Riva', role: 'trainer', isActive: true },
  { id: 't2', name: 'Tommaso Leone', role: 'trainer', isActive: true },
  { id: 't3', name: 'Ilaria Costa', role: 'trainer', isActive: true },
  { id: 't4', name: 'Nicola Bruni', role: 'trainer', isActive: true },
];

// Colonne: nome, modello, settimane di storico, fattore di carico, crescita,
// giorni alla scadenza, giorni dall'ultimo allenamento, obiettivo, trainer.
const CLIENT_SEED = [
  ['Luca Ferri', 'ppl', 16, 1, 0.2, 5, 2, 'Forza', 't1'],
  ['Giulia Conti', 'glutei', 10, 0.6, 0.22, -3, 1, 'Tonificazione', 't1'],
  ['Davide Greco', 'ul', 10, 1.15, 0, 18, 3, 'Massa', 't1'],
  ['Sara Marchetti', 'full', 7, 0.5, 0.12, 24, 17, 'Ripresa', 't2'],
  ['Andrea Villa', 'full', 6, 0.9, 0.08, 2, 3, 'Salute generale', 't1'],
  ['Chiara Rinaldi', 'ppl', 8, 0.55, 0.18, 33, 0, 'Forza', 't2'],
  ['Matteo Serra', 'ul', 9, 0.95, 0.15, 29, 2, 'Massa', 't3'],
  ['Paolo Neri', 'full', 5, 0.8, 0.1, 21, 4, 'Salute generale', 't1'],
  ['Elena Fabbri', 'glutei', 8, 0.65, 0.16, 37, 4, 'Tonificazione', 't3'],
  ['Simone Galli', null, 0, 1, 0, null, null, 'Primo mese', 't1'],
  ['Federica Longo', 'glutei', 8, 0.6, 0.14, -9, 5, 'Tonificazione', 't2'],
  ['Alessio Monti', 'ppl', 8, 1.1, 0.12, 4, 1, 'Forza', 't2'],
  ['Valentina Sala', 'ul', 8, 0.6, 0.15, 26, 3, 'Massa', 't3'],
  ['Giorgio Pace', 'full', 4, 0.7, 0.1, 30, 6, 'Salute generale', 't3'],
  ['Martina Rossi', 'full', 6, 0.5, 0.14, 11, 2, 'Primo mese', 't4'],
  ['Roberto Caruso', 'ul', 9, 1.05, 0.1, 6, 20, 'Massa', 't4'],
];

const TEMPLATE_OWNERS = { t0: ['full'], t1: ['ppl', 'glutei', 'ul', 'full'], t2: ['ppl', 'glutei', 'full'], t3: ['ul', 'full', 'glutei'], t4: ['full', 'ul'] };
/** Copia indipendente di una scheda nella raccolta di un trainer. */
const copyTemplate = (t, ownerId, name = t.name) => ({ ...clone(t), id: makeId(), ownerId, name });

// Segnaposto: testo e video di ogni esercizio verranno caricati più avanti.
const buildGuide = () => ({ description: '', videoUrl: '' });

/** Genera lo stato iniziale con date relative a oggi, così la demo è sempre attuale. */
function buildSeed() {
  let noise = 7;
  // Generatore deterministico: tutti devono vedere la stessa demo.
  const rnd = () => (noise = (noise * 16807) % 2147483647) / 2147483647;
  const today = startOfDay();
  const exercises = EXERCISE_SEED.map(([id, name, muscle, gear, spot]) => ({ id, name, muscle, gear, spot, ...buildGuide() }));
  const baseKg = Object.fromEntries(EXERCISE_SEED.map(r => [r[0], r[5]]));
  const gearOf = Object.fromEntries(EXERCISE_SEED.map(r => [r[0], r[3]]));
  const models = buildTemplates();
  const templates = Object.entries(TEMPLATE_OWNERS).flatMap(([ownerId, ids]) => ids.map(id => copyTemplate(models.find(t => t.id === id), ownerId)));
  const clients = CLIENT_SEED.map(([name, tpl, weeks, factor, growth, dueIn, lastAgo, goal, trainerId], n) => {
    const c = { id: 'c' + n, name, goal, trainerId, plans: [], routines: [], workouts: [] };
    if (!tpl) return c;
    const plan = clone(models.find(t => t.id === tpl));
    const end = addDays(today, dueIn);
    const start = addDays(end, -plan.weeks * 7);
    const kgAt = (ex, age) => {
      const step = gearOf[ex] === 'dumbbell' ? 2 : 2.5;
      return Math.round(baseKg[ex] * factor * (1 - growth * (age / Math.max(weeks, 1))) / step) * step;
    };
    plan.days.forEach(d => d.items.forEach(i => { i.kg = baseKg[i.ex] ? kgAt(i.ex, 0) : ''; }));
    if (n < 4) {
      const past = { ...clone(plan), id: makeId(), name: 'Fase di avvio', start: addDays(start, -43), end: addDays(start, -1), by: trainerId };
      past.days.forEach(d => d.items.forEach(i => { i.kg = baseKg[i.ex] ? kgAt(i.ex, Math.min(weeks, countDays(past.start, today) / 7)) : ''; }));
      c.plans.push(past);
    }
    c.plans.push({ ...plan, id: makeId(), start, end, by: trainerId });
    const gaps = plan.days.length === 3 ? [2, 2, 3] : [3, 4];
    const total = weeks * gaps.length;
    let ago = lastAgo;
    for (let k = 0; k < total; k++) {
      const d = plan.days[(total - 1 - k) % plan.days.length];
      const age = ago / 7;
      c.workouts.unshift({
        id: makeId(), name: d.name, dayId: d.id, at: addDays(today, -ago) + (17 + Math.floor(rnd() * 3)) * 36e5,
        min: 48 + Math.floor(rnd() * 22),
        items: d.items.map(i => ({ ex: i.ex, sets: Array.from({ length: i.sets }, (_, s) => {
          const target = parseReps(i.reps, s);
          const reps = growth ? target - (s === i.sets - 1 && rnd() > 0.5 ? 1 : 0) : target;
          return { kg: baseKg[i.ex] ? kgAt(i.ex, age) : 0, reps, type: 'N' };
        }) })),
      });
      ago += gaps[k % gaps.length];
    }
    // Un allenamento di oggi non può risultare nel futuro se la demo si apre al mattino.
    c.workouts.forEach(w => { w.at = Math.min(w.at, Date.now() - 36e5); });
    return c;
  });
  clients[0].routines.push({ id: makeId(), name: 'Richiamo braccia', days: [day('Richiamo braccia', [item('preacher', 3, '10', 22.5, 60), item('skull', 3, '10', 22.5, 60), item('hammer', 3, '12', 12, 60)])] });
  return { version: 3, staff: clone(STAFF_SEED), exercises, templates, clients, draft: null, active: {}, summary: null, ui: { me: 't1', view: 'trainer', page: 'home', clientId: null, who: 'c0', tab: 'train' } };
}

/** Aggiorna una demo salvata con una versione precedente, senza perdere ciò che contiene. */
function migrateState(saved) {
  if (!saved || !(saved.version >= 1 && saved.version <= 3)) return null;
  if (saved.version === 1) addTrainers(saved);
  if (saved.version === 2) addPlanHistory(saved);
  return saved;
}
function addTrainers(saved) {
  const seed = buildSeed();
  saved.clients.forEach(c => {
    c.trainerId = seed.clients.find(x => x.id === c.id)?.trainerId || 't1';
    if (c.plan) c.plan.by = c.trainerId;
  });
  saved.clients.push(...seed.clients.filter(c => !saved.clients.some(x => x.id === c.id)));
  saved.templates.forEach(t => { if (!['full', 'ppl', 'ul'].includes(t.id)) t.ownerId = 't1'; });
  saved.ui.me = 't1';
  // La pagina aperta potrebbe riguardare un cliente passato a un altro trainer.
  if (saved.ui.page === 'client') saved.ui.page = 'home';
  Object.assign(saved, { version: 2, staff: seed.staff });
}
function addPlanHistory(saved) {
  for (const c of saved.clients) {
    if (c.plans) continue;
    // Le vecchie schede passate non conservavano gli esercizi: si recuperano dal modello con lo stesso nome, se c'è.
    c.plans = c.pastPlans.map(p => ({ ...p, id: makeId(), by: c.trainerId, archivedAt: p.end, days: clone(saved.templates.find(t => t.name === p.name)?.days || []) }));
    if (c.plan) c.plans.push(c.plan);
    delete c.plan; delete c.pastPlans; delete c.usesApp;
  }
  // I modelli della palestra non esistono più: ogni account ne riceve una copia propria.
  saved.templates = saved.templates.flatMap(t => (t.ownerId ? [t] : saved.staff.map(s => copyTemplate(t, s.id))));
  saved.exercises.forEach(e => Object.assign(e, { ...buildGuide(), ...e }));
  if (saved.draft) Object.assign(saved.draft, { ownerId: saved.draft.ownerId || saved.ui.me, end: addDays(saved.draft.start, saved.draft.weeks * 7) });
  saved.ui.filter = 'all';
  Object.assign(saved, { version: 3, summary: null });
}

/** Ripetizioni previste per una serie: accetta "10", "8-10" (vale il massimo) e "12/10/8" (una per serie). */
function parseReps(text, index) {
  const parts = String(text).split('/');
  const part = parts[Math.min(index, parts.length - 1)];
  return Number((part.match(/\d+/g) || [0]).pop());
}

const estimateMax = s => s.kg * (1 + s.reps / 30);
const isWorkSet = s => s.type !== 'W';
const sumVolume = w => w.items.reduce((t, i) => t + i.sets.reduce((v, s) => v + (isWorkSet(s) ? s.kg * s.reps : 0), 0), 0);
const countSets = w => w.items.reduce((t, i) => t + i.sets.filter(isWorkSet).length, 0);

/** Serie temporale di un esercizio: un punto per allenamento con il valore migliore. */
function listProgress(client, ex) {
  return client.workouts.flatMap(w => {
    const sets = w.items.filter(i => i.ex === ex).flatMap(i => i.sets).filter(isWorkSet);
    if (!sets.length) return [];
    return [{ at: w.at, kg: Math.max(...sets.map(s => s.kg)), max: Math.max(...sets.map(estimateMax)), reps: Math.max(...sets.map(s => s.reps)) }];
  });
}

function findPrevious(client, ex) {
  for (let i = client.workouts.length - 1; i >= 0; i--) {
    const found = client.workouts[i].items.find(x => x.ex === ex);
    if (found) return found.sets;
  }
  return [];
}

const isArchived = p => Boolean(p.archivedAt);
/**
 * Scheda in corso: l'ultima iniziata e non sostituita. Resta in corso anche da scaduta, finché il trainer non ne assegna un'altra.
 */
function getPlan(client) {
  return client.plans.filter(p => !isArchived(p) && p.start <= Date.now()).reduce((a, b) => (!a || b.start >= a.start ? b : a), null);
}
/** Schede già assegnate che iniziano nei prossimi giorni, dalla più vicina. */
const listNextPlans = client => client.plans.filter(p => !isArchived(p) && p.start > Date.now()).sort((a, b) => a.start - b.start);
/** Schede sostituite, dalla più recente, con la data in cui hanno smesso di valere. */
function listPastPlans(client) {
  const current = getPlan(client);
  return client.plans.filter(p => p !== current && (isArchived(p) || p.start <= Date.now()))
    .map(p => ({ ...p, end: Math.min(p.end, p.archivedAt ?? current.start) })).sort((a, b) => b.end - a.end || b.start - a.start);
}
/** Allenamenti svolti con una certa scheda (o versione di scheda). */
function listPlanWorkouts(client, plan) {
  const from = plan.versionAt ?? plan.start, to = plan.archivedAt ?? Infinity;
  return client.workouts.filter(w => w.at >= from && w.at <= to && plan.days.some(d => d.id === w.dayId));
}

const countWeeks = (start, end) => Math.max(1, Math.ceil(countDays(start, end) / 7));
/** Stato della scheda: "none", "next", "expired" oppure "active". */
function getPlanState(client) {
  const plan = getPlan(client);
  if (!plan) return listNextPlans(client).length ? 'next' : 'none';
  return countDays(Date.now(), plan.end) < 0 ? 'expired' : 'active';
}

/** Giorno della scheda che segue l'ultimo svolto. */
function pickNextDay(client) {
  const days = getPlan(client)?.days;
  if (!days) return null;
  const last = client.workouts.findLast(w => days.some(d => d.id === w.dayId));
  return last ? days[(days.findIndex(d => d.id === last.dayId) + 1) % days.length] : days[0];
}
