// Riepilogo a fine allenamento: pochi numeri grandi, parole comuni, nessun termine tecnico.

// Pesi indicativi, dal più pesante: servono solo a rendere l'idea del totale sollevato.
const WEIGHT_EXAMPLES = [[6000, 'un elefante', 'elefanti'], [1000, 'un\'utilitaria', 'utilitarie'], [450, 'un pianoforte a coda', 'pianoforti a coda'], [70, 'una lavatrice', 'lavatrici']];
function describeWeight(kg) {
  const found = WEIGHT_EXAMPLES.find(([weight]) => kg >= weight);
  if (!found) return '';
  const n = Math.round(kg / found[0]);
  return `Più o meno come ${n === 1 ? found[1] : `${n} ${found[2]}`}`;
}

/** Giorni della settimana in corso, da lunedì, con l'indicazione di quelli allenati. */
function listWeekDays(client) {
  const monday = addDays(startOfDay(), -((new Date().getDay() + 6) % 7));
  return ['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((label, i) => {
    const from = addDays(monday, i), to = addDays(monday, i + 1);
    return { label, isToday: from === startOfDay(), isDone: client.workouts.some(w => w.at >= from && w.at < to) };
  });
}

const CONFETTI = [[24, 40, 20], [62, 18, -30], [104, 46, 60], [148, 14, 15], [196, 34, -50], [238, 12, 40], [282, 42, -15], [318, 22, 70], [14, 96, -40], [326, 92, 25], [44, 142, 50], [300, 140, -60]];
const CONFETTI_COLORS = ['#ffd23f', '#ff5d5d', '#4ade80', '#ffffff'];
// Colori dei dischi da gara: rosso 25 kg, blu 20, giallo 15, verde 10.
const PLATES = [['#e5383b', 12, 70], ['#ffd23f', 11, 58], ['#2fb45b', 10, 44]];
function renderBarbell() {
  const side = dir => PLATES.map(([color, w, h], i) => `<rect x="${170 + dir * (66 + i * 15) - w / 2}" y="${100 - h / 2}" width="${w}" height="${h}" rx="4" fill="${color}"/><rect x="${170 + dir * (66 + i * 15) - w / 2}" y="${100 - h / 2}" width="3" height="${h}" rx="1.500" fill="#fff" opacity=".35"/>`).join('');
  return `<svg class="lift" viewBox="0 0 340 150" aria-hidden="true">${CONFETTI.map(([x, y, r], i) => `<rect class="bit" style="animation-delay:${i * 40}ms" x="${x}" y="${y}" width="${i % 3 ? 7 : 11}" height="7" rx="${i % 2 ? 3.5 : 1}" fill="${CONFETTI_COLORS[i % 4]}" transform="rotate(${r} ${x} ${y})"/>`).join('')}
    <g class="bar"><rect x="52" y="96" width="236" height="8" rx="4" fill="#dfe5ee"/><rect x="52" y="101" width="236" height="3" rx="1.500" fill="#9fb0c8"/>${side(-1)}${side(1)}</g></svg>`;
}

function renderSummary(c) {
  const w = c.workouts.find(x => x.id === state.summary.workoutId), { records } = state.summary;
  const kg = sumVolume(w), week = listWeekDays(c), next = pickNextDay(c), nth = c.workouts.length;
  return `<div class="screen summary" data-scroll="summary${w.id}">${renderBarbell()}
    <h1>${nth === 1 ? 'Primo allenamento fatto' : 'Ottimo lavoro'}, ${esc(getFirstName(c))}!</h1>
    ${kg ? `<p class="total"><span>Oggi hai sollevato</span><b>${Math.round(kg).toLocaleString('it-IT', { useGrouping: 'always' })} kg</b><span>${describeWeight(kg)}</span></p>` : `<p class="total"><span>Oggi hai completato</span><b>${countSets(w)} serie</b></p>`}
    <div class="duo"><p><b>${w.min}</b>${w.min === 1 ? 'minuto' : 'minuti'}</p><p><b>${w.items.length}</b>${w.items.length === 1 ? 'esercizio' : 'esercizi'}</p></div>
    ${records.length ? `<p class="best">${icon('cup')}<span><b>${records.length === 1 ? 'Nuovo record' : `${records.length} nuovi record`}</b>${esc(records[0])}${records.length > 1 ? ` e ${plural(records.length - 1, 'altro', 'altri')}` : ''}</span></p>` : ''}
    <div class="week"><p>La tua settimana</p><ul>${week.map(d => `<li class="${d.isDone ? 'on' : ''}${d.isToday ? ' today' : ''}"><span>${d.label}</span><i>${d.isDone ? icon('check') : ''}</i></li>`).join('')}</ul></div>
    ${w.dayId && next ? `<p class="up-next">La prossima volta: <b>${esc(next.name)}</b></p>` : ''}</div>
    <div class="summary-end"><button class="btn full" data-act="close-summary">Fatto</button><div><button data-act="open-history" data-id="${w.id}">Vedi i dettagli</button>${w.dayId ? '' : `<button data-act="save-routine" data-id="${w.id}">Salva come scheda</button>`}</div></div>`;
}

const summaryActions = {
  'close-summary': () => { state.summary = null; state.ui.tab = 'train'; renderAll(); },
  'open-history': d => { state.summary = null; Object.assign(state.ui, { tab: 'history', openWorkout: d.id }); renderAll(); },
};
