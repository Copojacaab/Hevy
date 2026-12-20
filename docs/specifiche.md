# Specifiche, versione 1

Servizio per palestre: un'app con cui i clienti registrano gli allenamenti e un sito
da PC con cui i trainer creano le schede e le assegnano.

- **Base di partenza:** la demo in [`prototype/`](../prototype/) del 20 dicembre 2026.
  Per aspetto, testi e flussi fa fede la demo; per regole e dati fa fede questo
  documento. Le differenze volute sono nella [sezione 11](#11-differenze-dalla-demo).
- **Nome:** "Ghisa" è provvisorio.
- **Come leggere le scelte:** ciò che è segnato **[proposta]** non è ancora stato
  discusso e si può cambiare. Il resto è già deciso o già visibile nella demo.
  Le domande senza risposta sono nella [sezione 13](#13-punti-aperti).

## 1. Obiettivo e confini

Oggi i trainer compilano le schede in un altro programma, le stampano e le consegnano.
Da quel momento non sanno più se il cliente si allena, con quali carichi e quando la
scheda scade. Il servizio sostituisce la carta e riporta questi dati al trainer.

**Compreso nella versione 1**

- App del cliente: scheda attuale, schede passate, registrazione dell'allenamento,
  riepilogo finale, storico, progressi, schede proprie.
- Sito del trainer: panoramica, clienti, schede, editor, catalogo esercizi.
- Pagine del master: trainer, riassegnazione dei clienti, gestione del catalogo.
- Più palestre sullo stesso servizio, con dati separati.

**Escluso dalla versione 1**

- Pagamenti, abbonamenti, ingressi, prenotazione dei corsi.
- Chat, classifiche, funzioni social.
- Consigli automatici su carichi, recuperi o esercizi.
- Note mediche, infortuni, misure corporee, dieta.
- Stampa delle schede.
- Collegamento al gestionale della palestra.

## 2. Principi

1. **Pronto all'uso.** I clienti vanno dai 20 ai 70 anni, dal principiante all'esperto.
   L'app si apre su "Inizia allenamento" e non chiede configurazioni.
2. **Neutro.** Il sistema registra e mostra fatti: date, conteggi, carichi. Non giudica,
   non avvisa, non suggerisce e non ordina per urgenza. Sono esclusi testi come "da
   seguire" o "fermo da", colori di allarme e classifiche, sia sui clienti sia sui
   trainer. "Scaduta il 12 gen" è un fatto, quindi va bene.
3. **Solo digitale.** Nessun flusso prevede la carta.
4. **Funziona senza rete.** In sala il segnale può mancare: un allenamento non si perde
   mai e non si blocca mai in attesa del server.
5. **Niente sparisce.** Aggiornare una scheda non cancella quella precedente né lo
   storico.

L'unica pagina celebrativa è il riepilogo di fine allenamento, rivolta al cliente.

## 3. Glossario

Nel codice si usa sempre il termine inglese di questa tabella.

| Italiano | Codice | Significato |
|---|---|---|
| Palestra | `gym` | Il cliente che compra il servizio |
| Master | `master` | Titolare o responsabile: vede tutto e gestisce i trainer |
| Trainer | `trainer` | Chi prepara le schede per i propri clienti |
| Cliente | `client` | Chi si allena |
| Scheda (assegnata) | `plan` | Scheda di un cliente, con inizio e scadenza |
| Versione della scheda | `plan_version` | Contenuto di una scheda in un certo periodo |
| Scheda (raccolta del trainer) | `template` | Scheda riutilizzabile, senza cliente né date |
| Scheda del cliente | `routine` | Scheda creata dal cliente per sé, di un solo giorno |
| Giorno | `day` | Una seduta della scheda ("Spinta", "Giorno A") |
| Voce | `item` | Esercizio di un giorno, con serie, ripetizioni, carico, recupero e nota |
| Esercizio | `exercise` | Voce del catalogo della palestra |
| Postazione | `station` | Dove si trova l'attrezzo in sala ("Macchina 4") |
| Attrezzo | `equipment` | Bilanciere, manubri, macchina, cavi, corpo libero |
| Allenamento | `workout` | Seduta svolta e registrata |
| Serie | `set` | Ripetizioni consecutive con un carico |
| Recupero | `rest_s` | Pausa dopo una serie, in secondi |
| Scadenza | `end_date` | Ultimo giorno di validità della scheda |

## 4. Ruoli e permessi

| Azione | Cliente | Trainer | Master |
|---|---|---|---|
| Vedere schede, storico e progressi | Solo i propri | Solo dei propri clienti | Di tutti |
| Registrare allenamenti | Sì | No | No |
| Creare schede proprie (`routine`) | Sì | No | No |
| Creare un cliente | No | Sì, assegnato a sé | Sì, scegliendo il trainer |
| Creare, modificare e assegnare schede | No | Ai propri clienti | A tutti |
| Gestire la propria raccolta di schede | No | Sì | Sì |
| Vedere e copiare la raccolta di un altro | No | No | Sì |
| Consultare il catalogo esercizi | Sì | Sì | Sì |
| Modificare il catalogo: esercizi, spiegazioni, video, postazioni | No | No | **Sì** |
| Aggiungere, sospendere, riattivare trainer | No | No | Sì |
| Spostare un cliente a un altro trainer | No | No | Sì |
| Archiviare un cliente che lascia la palestra **[proposta]** | No | No | Sì |

- I permessi si controllano sul server a ogni richiesta. Nascondere un pulsante non
  basta.
- Una risorsa che l'utente non può vedere risponde `404`, così non se ne rivela
  l'esistenza.
- Quando un cliente cambia trainer, schede e storico lo seguono. Le schede già
  preparate continuano a mostrare il nome di chi le ha fatte.
- Sospendere un trainer che ha clienti richiede di scegliere a chi passano. L'accesso
  si interrompe subito, anche nelle sessioni già aperte.
- Le schede del trainer sospeso restano nella sua raccolta, visibili al master.

## 5. Regole

### 5.1 Contenuto di una scheda

- Una scheda ha un nome e almeno un giorno. Ogni giorno ha un nome e almeno un
  esercizio.
- Ogni voce ha serie (intero, minimo 1), ripetizioni, carico facoltativo, recupero in
  secondi e nota facoltativa per il cliente.
- Le ripetizioni sono un testo in uno di questi tre formati:

| Formato | Significato | Valore proposto al cliente |
|---|---|---|
| `10` | Uguali per tutte le serie | 10 |
| `8-10` | Intervallo | 10, il massimo |
| `12/10/8` | Una per serie | 12, poi 10, poi 8; le serie in più usano l'ultimo |

- Nella raccolta (`template`) la durata è in settimane e i carichi possono restare vuoti.
- Assegnando una scheda a un cliente, il carico di ogni esercizio diventa il più alto
  usato nell'ultimo allenamento in cui il cliente lo ha svolto. Senza storico resta
  quello della scheda di partenza. Il trainer può sempre cambiarlo.
- Ogni assegnazione è una copia: modificare la scheda nella raccolta non cambia quelle
  già assegnate.

### 5.2 Date e stato

Inizio e scadenza li decide il trainer. Le scorciatoie da 4, 6, 8 e 12 settimane
impostano la scadenza a inizio + settimane × 7 giorni. Sono date di calendario nel fuso
della palestra; il giorno di scadenza è compreso nella validità.

| Stato del cliente | Condizione |
|---|---|
| Scheda attiva (`active`) | C'è una scheda attuale e oggi non supera la scadenza |
| Scheda scaduta (`expired`) | C'è una scheda attuale ma la scadenza è passata |
| Programmata (`next`) | Nessuna scheda attuale, ma una inizia nei prossimi giorni |
| Senza scheda (`none`) | Nessuna scheda attuale né programmata |

- **Scheda attuale:** tra quelle già iniziate e non chiuse, quella con l'inizio più
  recente. A parità di data vale l'ultima assegnata.
- Una scheda scaduta resta attuale e utilizzabile finché non ne inizia un'altra: il
  cliente non rimane mai senza.
- La scadenza deve venire dopo l'inizio.
- Nei filtri, "Senza scheda" comprende anche i clienti con una scheda solo programmata.

### 5.3 Assegnare una scheda nuova

- **Inizio oggi o nel passato:** diventa subito quella attuale. Tutte le schede già
  iniziate vengono chiuse (`closed_at`), anche se la nuova è retrodatata.
- **Inizio futuro:** la scheda attuale resta valida. Il cliente vede la nuova come
  "Inizia il…". Quel giorno il cambio avviene da solo, anche con il telefono senza rete.
- Una scheda programmata si può eliminare prima che inizi. Una già iniziata no.

### 5.4 Modificare una scheda assegnata

La regola visibile all'utente: la versione precedente va in **Schede passate** solo se
il cliente l'ha già usata e cambia il lavoro da svolgere.

| Modifica | Effetto |
|---|---|
| Esercizi, ordine, giorni, serie, ripetizioni, carico | Nuova versione |
| Nota, recupero, nome della scheda o del giorno, date | Si aggiorna la versione esistente |

Nel database ogni modifica del lavoro crea sempre una nuova `plan_version`, e il lavoro
di una versione salvata non cambia più. "Schede passate" mostra le versioni sostituite
solo se hanno almeno un allenamento. Serve per il caso senza rete: il trainer può
modificare una scheda che risulta mai usata mentre il telefono ha un allenamento non
ancora inviato. Con le versioni immutabili quell'allenamento trova sempre la sua.

- I giorni mantengono lo stesso identificativo tra le versioni della stessa scheda. Una
  scheda nuova ha identificativi nuovi.
- Un allenamento resta legato alla versione con cui è iniziato, anche se la scheda
  cambia durante la seduta.
- Se due persone modificano la stessa scheda, la seconda riceve un errore di conflitto
  (`409`) e deve ricaricare. Nessuna modifica viene sovrascritta in silenzio.

### 5.5 Schede passate

Contengono le schede chiuse, quelle superate da una più recente e le versioni sostituite
già usate, dalla più recente. Trainer e cliente vedono nome, periodo effettivo, autore,
numero di allenamenti svolti e contenuto. Sono in sola lettura.

### 5.6 Allenamento

- L'app propone il giorno successivo all'ultimo svolto della scheda attuale, a
  rotazione. Con una scheda nuova propone il primo. Il cliente può iniziarne un altro.
- Si può iniziare anche da una scheda propria o da un allenamento libero.
- Un solo allenamento in corso per volta.
- **Valore proposto in ogni campo:** quello previsto dalla scheda; se manca, quello
  della stessa serie nell'ultimo allenamento. Spuntare una serie senza scrivere nulla
  conferma i valori proposti.
- Spuntare una serie avvia il recupero previsto, modificabile di 15 secondi per volta
  o saltabile.
- Correggere una serie già spuntata la riapre.
- **Tipi di serie:** normale, riscaldamento, drop set, cedimento. Il riscaldamento non
  conta in volume, numero di serie, record e progressi.
- Si salvano solo le serie completate, almeno una. Se ne restano aperte, l'app lo dice
  prima di chiudere.
- Annullare un allenamento richiede una conferma e non salva nulla.
- Toccando il nome dell'esercizio si aprono video e spiegazione.

### 5.7 Calcoli

| Dato | Formula |
|---|---|
| Volume | Somma di kg × ripetizioni. Si usano i kg scritti, senza raddoppiarli per i manubri |
| 1RM stimato | kg × (1 + ripetizioni / 30), il migliore dell'allenamento |
| Carico massimo | Il carico più alto dell'allenamento |
| Durata | Dall'inizio alla fine, in minuti, minimo 1 |
| Variazione nei progressi | Ultimo valore meno il primo registrato |
| Serie per muscolo (cliente) | Serie svolte negli ultimi 28 giorni |
| Serie per muscolo (editor) | Serie previste dalla scheda |

**Record.** Una serie è un record se supera sia lo storico sia le serie già fatte oggi
per carico, oppure per 1RM stimato. A corpo libero conta il numero di ripetizioni. Il
primo allenamento di un esercizio non genera record. Il riepilogo ne mostra al massimo
uno per esercizio.

### 5.8 Riepilogo finale

Compare sempre a fine allenamento, al posto dello storico:

- saluto con il nome ("Primo allenamento fatto" la prima volta);
- chili totali con un paragone di uso comune, oppure numero di serie se tutto è a corpo
  libero;
- minuti ed esercizi;
- record, se ce ne sono;
- giorni allenati della settimana, da lunedì;
- prossimo giorno previsto, se l'allenamento veniva da una scheda;
- **Fatto** come pulsante principale, **Vedi i dettagli** per aprire lo storico su
  quell'allenamento, **Salva come scheda** solo per gli allenamenti liberi.

| Da | Paragone |
|---|---|
| 70 kg | Lavatrice |
| 450 kg | Pianoforte a coda |
| 1.000 kg | Utilitaria |
| 6.000 kg | Elefante |

Si usa il paragone più pesante che il totale raggiunge, con il numero arrotondato
all'intero. Sotto 70 kg non compare.

### 5.9 Catalogo esercizi

- Ogni palestra ha il proprio catalogo, copiato alla creazione da uno iniziale. La demo
  ne contiene 35.
- Solo il master lo modifica. Un trainer a cui manca un esercizio lo chiede al master.
- Ogni esercizio ha nome unico nella palestra, muscolo, attrezzo, postazione,
  spiegazione e video. Gli ultimi tre sono facoltativi.
- Muscoli: petto, dorso, spalle, bicipiti, tricipiti, quadricipiti, femorali, glutei,
  polpacci, addome.
- Un esercizio non si elimina, si archivia: sparisce dalle ricerche ma resta leggibile
  in schede e storico. **[proposta]**

## 6. Schermate

### App del cliente

| Schermata | Contenuto |
|---|---|
| Allenati | Prossimo giorno con "Inizia allenamento", scheda attuale, schede programmate, Schede passate, schede proprie, allenamento libero |
| Allenamento in corso | Durata, volume, serie; per ogni esercizio valori precedenti, campi, spunta e nota del trainer; recupero in basso. Riducibile |
| Riepilogo | Vedi 5.8 |
| Storico | Allenamenti a settimana nelle ultime 8, elenco apribile di tutti gli allenamenti, che il cliente può correggere o eliminare **[proposta]** |
| Progressi | Andamento per esercizio (carico massimo o 1RM stimato), record personali, serie per muscolo |
| Accesso | Email e codice, vedi 9.1 |

Volume, tipi di serie e 1RM stimato restano visibili a tutti.

### Sito del trainer

| Schermata | Contenuto |
|---|---|
| Panoramica | Chi si sta allenando ora, durata delle schede su una linea del tempo, ultimi allenamenti |
| Clienti | Ricerca, filtri per stato della scheda, ordine per nome (iniziale), scadenza o ultimo allenamento |
| Cliente | Dati essenziali, scheda attuale e programmate, progressi, allenamenti, schede passate |
| Schede | La propria raccolta: crea, modifica, duplica, assegna, elimina |
| Editor | Nome, date, giorni, esercizi con ricerca rapida da tastiera, ultimi carichi del cliente, serie per muscolo |
| Esercizi | Catalogo e pagina di ogni esercizio con video e spiegazione |

### Pagine aggiuntive del master

| Schermata | Contenuto |
|---|---|
| La palestra | Conteggi generali, elenco trainer in ordine alfabetico, ultime schede assegnate |
| Trainer | Clienti con riassegnazione, raccolta di schede, sospensione e riattivazione |

Le azioni reversibili offrono "Annulla" nel messaggio di conferma, come nella demo.

## 7. Architettura [proposta]

```
App cliente (PWA) ──┐
                    ├── HTTPS ── FastAPI ── PostgreSQL
Sito trainer ───────┘               └────── Archivio file (video)
```

| Parte | Scelta | Motivo |
|---|---|---|
| Server | Python, FastAPI, SQLAlchemy, Alembic | Un solo servizio basta per questi volumi |
| Dati | PostgreSQL | Relazioni forti, isolamento per riga tra palestre |
| Interfacce | TypeScript, React, Vite; due ingressi e una parte condivisa | Grafici, scheda ed esercizi sono gli stessi nelle due interfacce |
| Dati sul telefono | IndexedDB | Serve per lavorare senza rete |
| Video | Archivio compatibile S3, nell'Unione europea | I file grandi restano fuori dal database |

**App web installabile (PWA) e non app da store.** Un solo codice per iPhone, Android e
PC, aggiornamenti immediati e nessuna approvazione degli store. Il rischio è il recupero
a schermo bloccato, perché il telefono può sospendere una pagina web:

- durante l'allenamento l'app tiene acceso lo schermo. Nelle app web installate su
  iPhone funziona da iOS 18.4
  ([note di Safari 18.4](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes.md));
- il recupero si calcola dall'ora di fine, quindi è corretto quando lo schermo si
  riaccende;
- **la fase 0 lo verifica su telefoni veri.** Se non basta, la stessa app si racchiude
  in un'app nativa con notifiche locali, senza riscriverla.

**Regole calcolate in due posti.** Scheda attuale e stato servono al server (filtri) e
al telefono (cambio automatico senza rete). I casi di prova stanno in un unico file JSON
eseguito dai test Python e TypeScript, così le due versioni non divergono.

```
backend/     API, modelli, migrazioni, test
frontend/    client/, trainer/, shared/
test-cases/  casi comuni in JSON
docs/        questo documento
prototype/   demo, solo riferimento
```

## 8. Dati

Ogni tabella ha `id` (UUID), `created_at`, `updated_at` e, tranne `gyms`, `gym_id`.

| Tabella | Campi principali |
|---|---|
| `gyms` | `name`, `slug`, `timezone`, `is_active` |
| `users` | `name`, `email` (unica nella palestra), `role`, `is_active` |
| `clients` | `user_id`, `trainer_id`, `goal`, `archived_at` |
| `exercises` | `name`, `muscle`, `equipment`, `station`, `description`, `video_key`, `archived_at` |
| `templates` | `owner_id`, `name`, `duration_weeks`, `days` |
| `plans` | `client_id`, `author_id`, `name`, `start_date`, `end_date`, `closed_at`, `revision` |
| `plan_versions` | `plan_id`, `number`, `days`, `author_id`, `replaced_at` |
| `routines` | `client_id`, `name`, `days` |
| `workouts` | `client_id`, `name`, `plan_version_id`, `routine_id`, `day_id`, `started_at`, `duration_min` |
| `workout_sets` | `workout_id`, `exercise_id`, `exercise_position`, `position`, `type`, `weight_kg`, `reps` |
| `active_workouts` | `client_id` (unico), `name`, `started_at`, `expires_at` |
| `sessions` | `user_id`, `token_hash`, `expires_at`, `revoked_at` |
| `login_codes` | `user_id`, `code_hash`, `expires_at`, `attempts`, `used_at` |

- **`days` è un JSON** con la stessa forma in `templates`, `plan_versions` e `routines`:
  una scheda si legge e si salva sempre intera. Il server ne valida la struttura e
  controlla che gli esercizi esistano nella palestra.
- **Le serie svolte sono righe**, perché su di esse si calcolano record e progressi.
- `weight_kg` è un decimale con due cifre, mai virgola mobile. `0` indica corpo libero.
- `revision` cresce a ogni modifica e serve a riconoscere i conflitti.
- Record, volume, stato della scheda e scheda attuale si calcolano e non si salvano.
- `goal` è un testo breve. Il campo avverte di non scrivere dati sanitari.

Forma di `days`:

```json
[
  {
    "id": "0b6c…",
    "name": "Spinta",
    "items": [
      {
        "exercise_id": "51fe…",
        "sets": 4,
        "reps": "6-8",
        "weight_kg": 72.5,
        "rest_s": 150,
        "note": "Fermo di un secondo al petto"
      }
    ]
  }
]
```

### 8.1 Funzionamento senza rete

- Il telefono conserva schede attuali, programmate e passate, schede proprie, catalogo
  (senza video) e tutto lo storico del cliente.
- L'allenamento in corso si salva sul telefono a ogni modifica e sopravvive alla
  chiusura dell'app.
- L'identificativo dell'allenamento nasce sul telefono. L'invio si può ripetere senza
  creare doppioni.
- Ciò che non è stato inviato resta in coda. L'app riprova quando torna la rete, quando
  si apre e dopo ogni allenamento.
- Finché la coda non è vuota, lo storico indica "Da inviare" e l'uscita dall'account
  chiede conferma.
- L'app chiede al browser di non eliminare i dati salvati e aggiorna le schede a ogni
  apertura e ritorno in primo piano.
- Allenamenti e schede proprie li scrive solo il cliente, le schede assegnate solo lo
  staff: tra telefono e server non nascono conflitti da risolvere. Se il cliente usa due
  telefoni, per le schede proprie vale l'ultima modifica.
- "Si sta allenando ora" compare solo se il telefono ha rete e scade dopo 4 ore.

Il sito del trainer richiede la rete. La bozza aperta nell'editor resta salvata nel
browser.

### 8.2 API

Prefisso `/api/v1`, JSON, date in ISO 8601.

| Metodo e percorso | Chi | Uso |
|---|---|---|
| `POST /auth/codes`, `POST /auth/sessions`, `DELETE /auth/sessions/current` | Tutti | Codice, accesso, uscita |
| `GET /me` | Tutti | Utente e palestra |
| `GET /me/sync?since=` | Cliente | Tutto ciò che è cambiato dall'ultima volta, eliminazioni comprese |
| `PUT`, `DELETE /me/workouts/{id}` | Cliente | Invio ripetibile, correzione o eliminazione di un allenamento |
| `PUT`, `DELETE /me/active-workout` | Cliente | Inizio e fine di "si sta allenando ora" |
| `PUT`, `DELETE /me/routines/{id}` | Cliente | Schede proprie |
| `GET /overview` | Staff | Dati della panoramica |
| `GET`, `POST /clients`, `GET`, `PATCH /clients/{id}` | Staff | Clienti; `trainer_id` solo master |
| `GET /clients/{id}/workouts`, `GET /clients/{id}/progress` | Staff | Storico a pagine, andamento |
| `GET`, `POST /clients/{id}/plans` | Staff | Elenco e assegnazione |
| `PUT`, `DELETE /plans/{id}` | Staff | Modifica (con `revision`), eliminazione se non iniziata |
| `GET`, `POST /templates`, `PUT`, `DELETE /templates/{id}`, `POST /templates/{id}/copies` | Staff | Raccolta |
| `GET /exercises` | Tutti | Catalogo |
| `POST /exercises`, `PATCH /exercises/{id}`, `PUT /exercises/{id}/video` | Master | Gestione del catalogo |
| `GET`, `POST /trainers`, `GET /trainers/{id}` | Master | Trainer |
| `POST /trainers/{id}/suspension`, `DELETE /trainers/{id}/suspension` | Master | Sospensione con `move_clients_to`, riattivazione |

## 9. Accesso, sicurezza e dati personali

### 9.1 Accesso [proposta]

- Ogni palestra ha il proprio indirizzo (`nomepalestra.dominio`). Un'email appartiene a
  un solo account per palestra.
- Si entra con email e codice di 6 cifre ricevuto per posta. Non ci sono password da
  ricordare o da recuperare.
- Si usa un codice e non un link perché su iPhone un link dalla posta si apre nel
  browser e non nell'app installata, che resterebbe senza accesso.
- Il codice dura 10 minuti, vale una volta e ammette 5 tentativi. Le richieste sono
  limitate per email e per indirizzo di rete.
- La risposta è identica anche se l'email non esiste.
- La sessione dura 90 giorni dall'ultimo uso ed è un cookie `HttpOnly`, `Secure`,
  `SameSite=Lax`. È registrata sul server, quindi si revoca subito.
- Alla creazione, cliente e trainer ricevono un'email con l'indirizzo e le istruzioni
  per installare l'app.

### 9.2 Separazione tra palestre

- `gym_id` viene dalla sessione, mai dalla richiesta.
- In aggiunta ai controlli dell'applicazione, PostgreSQL applica l'isolamento per riga:
  un filtro dimenticato non deve mostrare dati di un'altra palestra.
- Una nuova palestra si crea con un comando da terminale. Nessuna pagina dedicata nella
  versione 1.

### 9.3 Dati personali

Da far verificare a un consulente prima del primo cliente vero:

- la palestra è titolare dei dati, noi ne siamo responsabili: serve un contratto tra le
  parti e un'informativa per i clienti;
- se storico, carichi e obiettivi rientrino tra i dati sulla salute;
- se i dati per trainer visti dal master configurino un controllo a distanza dei
  lavoratori (art. 4 dello Statuto dei Lavoratori).

Già previsto dal progetto:

- si raccolgono solo nome, email, obiettivo e allenamenti;
- il master vede conteggi, mai confronti o classifiche tra trainer;
- un cliente può ottenere una copia dei propri dati e farli cancellare; nella versione 1
  lo facciamo noi con un comando, su richiesta della palestra;
- server, copie di sicurezza e video restano nell'Unione europea;
- nei log non compaiono email, nomi, codici o contenuti delle schede.

## 10. Requisiti di qualità [proposta]

| Requisito | Valore |
|---|---|
| Registrare una serie | Risposta entro 100 ms, senza attendere la rete |
| Apertura dell'app già installata, senza rete | Entro 2 secondi |
| Pagine del trainer con 2.000 clienti nella palestra | Entro 1 secondo |
| Compatibilità app | iOS 18.4 e successivi, Chrome su Android delle ultime due versioni |
| Compatibilità sito | Chrome, Edge, Firefox e Safari, ultime due versioni |
| Accessibilità | WCAG 2.2 AA, pulsanti da almeno 44 px, testo ingrandibile al 200% |
| Aspetto | Tema chiaro e scuro |
| Lingua | Italiano, con i testi raccolti in un solo punto |
| Copie di sicurezza | Ogni giorno, conservate 30 giorni, con ripristino provato prima del collaudo |
| Errori | Registrati sul server con un identificativo della richiesta |

**Video.** Il master carica file fino a 60 secondi e 200 MB. Il server li converte in
MP4 H.264 a 720p senza audio. Il video si scarica solo quando il cliente preme play.

## 11. Differenze dalla demo

| Nella demo | Nel prodotto |
|---|---|
| Si sceglie l'account da un elenco | Accesso con email e codice |
| Vista "Affiancati", "Ripristina", scelta del cliente | Non esistono |
| Nuovo cliente e nuovo trainer senza email | Email obbligatoria |
| Una scheda non si può togliere dalla raccolta | Si può eliminare |
| Una scheda retrodatata può non diventare attuale | Lo diventa sempre (5.3) |
| Rinominare un giorno crea una versione | Non la crea (5.4) |
| Storico limitato agli ultimi 12 allenamenti | Completo, caricato a pagine |
| Un allenamento concluso non si può cambiare | Il cliente può correggerlo o eliminarlo |
| "Scheda aggiornata sul telefono di Luca" | "Scheda assegnata": il telefono può essere senza rete |
| `spot`, `gear` nel codice | `station`, `equipment` |

## 12. Fasi e collaudo

| Fase | Contenuto | È conclusa quando |
|---|---|---|
| 0. Verifica | Prova su telefoni veri: installazione, schermo acceso, recupero, uso senza rete, codice via email. Risposte della palestra ai punti aperti | La scelta tra PWA e app nativa è confermata |
| 1. Percorso minimo | Palestra, accesso, permessi; un trainer assegna una scheda semplice; il cliente la svolge e la invia | Una scheda arriva dal PC al telefono e l'allenamento torna al trainer; passano i casi 16 e 19 |
| 2. Trainer | Editor completo, raccolta, date, versioni, schede passate, catalogo | Passano i casi da 1 a 9 |
| 3. Cliente | Riepilogo, storico, progressi, record, schede proprie, coda senza rete | Passano i casi da 10 a 15 |
| 4. Master | Trainer, riassegnazioni, sospensione, spiegazioni, video | Passano i casi 17, 18 e 20 |
| 5. Prova in palestra | Un trainer e una decina di clienti volontari | Nessun allenamento perso e problemi emersi risolti |

### Casi di prova

| # | Situazione | Risultato atteso |
|---|---|---|
| 1 | Nuova scheda con inizio oggi | Diventa attuale; la precedente è in Schede passate |
| 2 | Nuova scheda con inizio tra 5 giorni | L'attuale resta fino al quinto giorno, poi cambia senza rete |
| 3 | Nuova scheda retrodatata a prima di quella attuale | Diventa comunque attuale |
| 4 | Scadenza uguale o precedente all'inizio | Salvataggio rifiutato con un messaggio |
| 5 | Cambio di un carico in una scheda già usata | La versione precedente è in Schede passate |
| 6 | Cambio di un carico in una scheda mai usata | Nessuna scheda passata in più |
| 7 | Cambio di una nota o del nome di un giorno | Nessuna nuova versione |
| 8 | Scheda modificata mentre il telefono ha un allenamento non inviato | L'allenamento risulta svolto con la versione precedente, che compare in Schede passate |
| 9 | Trainer e master modificano insieme la stessa scheda | Il secondo riceve il conflitto, nulla si perde |
| 10 | Scheda scaduta da 10 giorni | Il cliente può ancora allenarsi; nessun avviso |
| 11 | Intero allenamento senza rete, app chiusa e riaperta | Serie conservate e inviate al ritorno della rete |
| 12 | Stesso allenamento inviato due volte | Nello storico compare una volta |
| 13 | Serie di riscaldamento molto pesante | Nessun effetto su volume, record e progressi |
| 14 | Allenamento solo a corpo libero | Il riepilogo mostra le serie e non i chili |
| 15 | Primo allenamento di un esercizio | Nessun record |
| 16 | Trainer apre l'indirizzo di un cliente altrui | `404` |
| 17 | Trainer tenta di modificare un esercizio via API | `403`, catalogo invariato |
| 18 | Trainer con clienti sospeso | Clienti passati al collega scelto; sessione aperta interrotta |
| 19 | Utente di una palestra chiede dati di un'altra | `404`, anche senza il filtro dell'applicazione |
| 20 | Esercizio archiviato | Assente dalle ricerche, leggibile in schede e storico |

## 13. Punti aperti

Finché non arriva una risposta si procede con la scelta provvisoria.

| # | Domanda | Per chi | Scelta provvisoria |
|---|---|---|---|
| 1 | Il titolare segue anche clienti propri? | Palestra | No: i clienti si assegnano solo ai trainer |
| 2 | Chi inserisce i nuovi clienti? Serve un account per la reception? | Palestra | Trainer e master |
| 3 | Un trainer può vedere i clienti dei colleghi, per esempio per una sostituzione? | Palestra | No: il master riassegna il cliente |
| 4 | Che cosa succede ai dati di chi lascia la palestra, e dopo quanto si cancellano? | Palestra, consulente | L'account si archivia; nessuna cancellazione automatica |
| 5 | Il cliente può correggere o eliminare un allenamento concluso? Un "200" scritto per errore resterebbe un record | Noi | Sì, solo i propri |
| 6 | I clienti attuali si importano dal gestionale? | Palestra | No, si inseriscono a mano |
| 7 | Chi registra i video e con quali diritti? | Palestra | Il master, con materiale proprio |
| 8 | Nome, marchio e dominio | Noi | "Ghisa", da verificare prima dell'uso pubblico |
| 9 | Prezzo e contratto con la palestra | Noi | Gestiti fuori dal software |
