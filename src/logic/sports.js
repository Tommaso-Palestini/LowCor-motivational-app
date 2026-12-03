import { toDateString } from "./dates";
import { formatDuration } from "./time";
import { locale, t } from "../i18n";

// Allenamenti: { id, sport, date, minutes, distance, notes, exercises, createdAt }.
// La distanza è nell'unità dello sport (km per corsa e bici, metri per il nuoto);
// gli esercizi esistono solo in palestra: { name, sets, reps, kg }.
export const SPORTS = [
  { id: "palestra", label: "Palestra", gym: true },
  { id: "corsa", label: "Corsa", unit: "km" },
  { id: "bici", label: "Bici", unit: "km" },
  { id: "nuoto", label: "Nuoto", unit: "m" },
  { id: "camminata", label: "Camminata", unit: "km" },
  { id: "calcio", label: "Calcio" },
  { id: "basket", label: "Basket" },
  { id: "pallavolo", label: "Pallavolo" },
  { id: "tennis", label: "Tennis" },
  { id: "padel", label: "Padel" },
  { id: "arrampicata", label: "Arrampicata" },
  { id: "yoga", label: "Yoga" },
];

export const WORKOUT_MINUTES_MAX = 600;
export const EXERCISE_NAME_MAX = 60;
const DISTANCE_MAX = { km: 500, m: 20000 };
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function sportById(id) {
  return SPORTS.find((sport) => sport.id === id) || null;
}

function bounded(value, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min) {
    return null;
  }
  return Math.min(number, max);
}

function cleanExercises(exercises) {
  return (Array.isArray(exercises) ? exercises : [])
    .map((exercise) => ({
      name: String(exercise.name ?? "").trim().slice(0, EXERCISE_NAME_MAX),
      sets: Math.round(bounded(exercise.sets, 1, 50) ?? 0),
      reps: Math.round(bounded(exercise.reps, 1, 500) ?? 0),
      kg: Math.round((bounded(exercise.kg, 0, 1000) ?? 0) * 10) / 10,
    }))
    .filter((exercise) => exercise.name && exercise.sets > 0 && exercise.reps > 0);
}

// Restituisce l'elenco aggiornato; un allenamento senza sport valido o senza durata non entra
export function addWorkout(workouts, draft, now = new Date()) {
  const sport = sportById(draft.sport);
  const minutes = Math.round(bounded(draft.minutes, 1, WORKOUT_MINUTES_MAX) ?? 0);
  if (!sport || minutes === 0) {
    return workouts;
  }
  const distance = sport.unit ? bounded(draft.distance, 0.01, DISTANCE_MAX[sport.unit]) : null;
  return [
    {
      id: crypto.randomUUID(),
      sport: sport.id,
      date: DATE_PATTERN.test(draft.date || "") ? draft.date : toDateString(now),
      minutes,
      distance: distance === null ? null : Math.round(distance * 100) / 100,
      notes: String(draft.notes ?? "").trim().slice(0, 500),
      exercises: sport.gym ? cleanExercises(draft.exercises) : [],
      createdAt: now.toISOString(),
    },
    ...workouts,
  ];
}

export function deleteWorkout(workouts, workoutId) {
  return workouts.filter((workout) => workout.id !== workoutId);
}

// Chili sollevati in tutto: serie × ripetizioni × kg
export function workoutVolume(workout) {
  return (workout.exercises || []).reduce((sum, exercise) => sum + exercise.sets * exercise.reps * exercise.kg, 0);
}

// Passo in minuti al km (solo corsa e camminata), es. 5.5 = 5'30"
export function pace(workout) {
  if (!["corsa", "camminata"].includes(workout.sport) || !workout.distance) {
    return null;
  }
  return workout.minutes / workout.distance;
}

export function formatPace(minutesPerKm) {
  const total = Math.round(minutesPerKm * 60);
  return `${Math.floor(total / 60)}'${String(total % 60).padStart(2, "0")}"`;
}

// Riepilogo di un insieme di giorni: sessioni, minuti e il dettaglio per sport (dal più praticato)
export function summarize(workouts, dates) {
  const days = new Set(dates);
  const inRange = workouts.filter((workout) => days.has(workout.date));
  const bySport = new Map();
  for (const workout of inRange) {
    const entry = bySport.get(workout.sport) || { sport: workout.sport, sessions: 0, minutes: 0, distance: 0 };
    entry.sessions += 1;
    entry.minutes += workout.minutes;
    entry.distance += workout.distance || 0;
    bySport.set(workout.sport, entry);
  }
  return {
    sessions: inRange.length,
    minutes: inRange.reduce((sum, workout) => sum + workout.minutes, 0),
    bySport: [...bySport.values()].sort((a, b) => b.minutes - a.minutes || a.sport.localeCompare(b.sport)),
  };
}

// Il carico più alto mai alzato per ogni esercizio, con la data: { name, kg, reps, date }
export function personalBests(workouts) {
  const bests = new Map();
  for (const workout of workouts) {
    for (const exercise of workout.exercises || []) {
      const key = exercise.name.toLocaleLowerCase();
      const best = bests.get(key);
      if (!best || exercise.kg > best.kg || (exercise.kg === best.kg && workout.date < best.date)) {
        bests.set(key, { name: exercise.name, kg: exercise.kg, reps: exercise.reps, date: workout.date });
      }
    }
  }
  return [...bests.values()].sort((a, b) => b.kg - a.kg || a.name.localeCompare(b.name));
}

// Nomi degli esercizi già usati, per suggerirli mentre scrivi
export function knownExercises(workouts) {
  return [...new Set(workouts.flatMap((workout) => (workout.exercises || []).map((exercise) => exercise.name)))].sort();
}

// Cosa dice un allenamento in una riga: distanza e passo, oppure i chili sollevati
export function workoutDetail(workout) {
  const sport = sportById(workout.sport);
  const parts = [formatDuration(workout.minutes)];
  if (workout.distance) {
    parts.push(`${workout.distance.toLocaleString(locale())} ${sport?.unit || ""}`.trim());
  }
  const minutesPerKm = pace(workout);
  if (minutesPerKm) {
    parts.push(`${formatPace(minutesPerKm)}/km`);
  }
  const volume = workoutVolume(workout);
  if (volume > 0) {
    parts.push(`${Math.round(volume).toLocaleString(locale())} kg ${t("sollevati")}`);
  }
  return parts.join(", ");
}
