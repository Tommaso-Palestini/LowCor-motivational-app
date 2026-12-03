import { addDays, toDateString } from "./dates";
import { blockDuration, formatDuration } from "./time";

// I widget della dashboard, nell'ordine di partenza. span = colonne su 12.
export const WIDGETS = [
  { id: "kpis", label: "Numeri di oggi", span: 12 },
  { id: "tasks", label: "Da fare", span: 8 },
  { id: "agenda", label: "Agenda di oggi", span: 4 },
  { id: "sport", label: "Sport", span: 6 },
  { id: "reminders", label: "Promemoria", span: 6 },
  { id: "goals", label: "Obiettivi della settimana", span: 6 },
  { id: "inbox", label: "Da smistare", span: 6 },
  { id: "savings", label: "Salvadanaio", span: 12 },
  { id: "chart", label: "Andamento", span: 12 },
];

export const SPANS = [4, 6, 8, 12];

// La disposizione salvata ({ id, span, hidden }[]) completata con i widget arrivati dopo,
// senza quelli che non esistono più e con larghezze valide.
export function resolveWidgets(saved) {
  const known = new Map(WIDGETS.map((widget) => [widget.id, widget]));
  const list = (Array.isArray(saved) ? saved : [])
    .filter((item) => known.has(item.id))
    .filter((item, index, all) => all.findIndex((other) => other.id === item.id) === index)
    .map((item) => ({
      id: item.id,
      span: SPANS.includes(item.span) ? item.span : known.get(item.id).span,
      hidden: Boolean(item.hidden),
    }));
  const present = new Set(list.map((item) => item.id));
  return [
    ...list,
    ...WIDGETS.filter((widget) => !present.has(widget.id)).map((widget) => ({
      id: widget.id,
      span: widget.span,
      hidden: false,
    })),
  ];
}

export function moveWidget(list, id, step) {
  const from = list.findIndex((item) => item.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= list.length) {
    return list;
  }
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function setWidget(list, id, changes) {
  return list.map((item) => (item.id === id ? { ...item, ...changes } : item));
}

// ---- Grafico in fondo alla dashboard ----

export const METRICS = [
  { id: "time", label: "Tempo", unit: "min" },
  { id: "sport", label: "Sport", unit: "min" },
  { id: "tasks", label: "Cose fatte", unit: "" },
];

// Un valore per giorno, dal più vecchio a oggi:
// time = minuti dei blocchi chiusi (focus compreso), sport = minuti di allenamento, tasks = cose da fare spuntate
export function dailySeries(data, metric, today, days = 14) {
  const dates = Array.from({ length: days }, (_, index) => addDays(today, index - days + 1));
  const totals = new Map(dates.map((date) => [date, 0]));
  const add = (date, amount) => totals.has(date) && totals.set(date, totals.get(date) + amount);

  if (metric === "time") {
    for (const block of data.blocks || []) {
      if (block.done) {
        add(block.date, blockDuration(block));
      }
    }
  } else if (metric === "sport") {
    for (const workout of data.workouts || []) {
      add(workout.date, workout.minutes);
    }
  } else {
    for (const job of data.jobs || []) {
      if (job.done && job.doneAt) {
        add(toDateString(new Date(job.doneAt)), 1);
      }
    }
  }
  return dates.map((date) => ({ date, value: totals.get(date) }));
}

// Tacche dell'asse: passi tondi, la più alta sopra il massimo; per i conteggi solo numeri interi
// Con minutes oltre le due ore le tacche cadono su ore intere
export function niceTicks(max, { count = 4, integer = false, minutes = false } = {}) {
  if (minutes && max > 120) {
    return niceTicks(max / 60, { count, integer: true }).map((hours) => hours * 60);
  }
  const raw = Math.max(max, 1) / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const factors = integer ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  let step = factors.map((factor) => factor * magnitude).find((value) => value >= raw);
  if (integer) {
    step = Math.max(1, Math.round(step));
  }
  const top = (Math.floor(max / step) + 1) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, index) => Math.round(index * step * 100) / 100);
}

// Minuti per assi e didascalie: "0", "90′" o "2 h" sull'asse, "1 h 30 min" altrove
export function formatMinutes(value, short = false) {
  if (value === 0) {
    return "0";
  }
  if (short) {
    return value >= 60 && value % 60 === 0 ? `${value / 60} h` : `${value}′`;
  }
  return formatDuration(Math.round(value));
}
