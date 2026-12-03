export const sampleActivities = [
  {
    id: "a1",
    name: "Palestra",
    energy: "high",
    type: "fixed",
    status: "active",
    goal: { amount: 5, period: "week" },
    resumeNote: "",
  },
  {
    id: "a2",
    name: "Dieta",
    energy: "low",
    type: "fixed",
    status: "active",
    goal: { amount: 1, period: "day" },
    resumeNote: "",
  },
  {
    id: "a3",
    name: "Inglese",
    energy: "medium",
    type: "passion",
    status: "focus",
    goal: { amount: 4, period: "week" },
    resumeNote: "",
  },
  {
    id: "a4",
    name: "Blender",
    energy: "medium",
    type: "passion",
    status: "parked",
    goal: { amount: 3, period: "week" },
    resumeNote: "Ero arrivato ai materiali, sezione 6 del corso",
  },
];

export const sampleBlocks = [
  {
    id: "b1",
    date: "2026-10-10",
    start: "09:00",
    end: "10:30",
    activityId: "a1",
    done: true,
  },
  {
    id: "b2",
    date: "2026-10-10",
    start: "15:00",
    end: "16:00",
    activityId: "a3",
    done: false,
  },
];

export const sampleCards = [
  {
    id: "c1",
    activityId: "a3",
    type: "micro-task",
    text: "Ripassa 5 phrasal verbs",
    views: 0,
    completed: 0,
    skipped: 0,
  },
  {
    id: "c2",
    activityId: "a1",
    type: "fact",
    text: "Il muscolo cresce durante il recupero, non durante l'allenamento",
    views: 0,
    completed: 0,
    skipped: 0,
  },
];

// Cartelle, cose da fare e allenamenti dell'esempio: datati rispetto a oggi, così dashboard e grafico non partono vuoti
function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function day(days) {
  const date = daysAgo(days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export const sampleFolders = [
  { id: "f1", name: "Casa" },
  { id: "f2", name: "Lavoro" },
];

export const sampleJobs = [
  { title: "Pagare la bolletta della luce", folderId: "f1", date: day(0) },
  { title: "Rispondere alla mail di Marta sul preventivo", folderId: "f2", date: day(1) },
  { title: "Prenotare la revisione dell'auto", folderId: "f1", date: null },
  { title: "Preparare le slide di lunedì", folderId: "f2", date: day(-2) },
  { title: "Comprare le scarpe da corsa nuove", folderId: null, date: null },
].map((job, index) => ({
  id: `j${index + 1}`,
  notes: "",
  time: null,
  minutes: null,
  energy: "medium",
  done: false,
  doneAt: null,
  createdAt: daysAgo(3).toISOString(),
  ...job,
}));

export const sampleWorkouts = [
  { sport: "corsa", ago: 0, minutes: 34, distance: 6.2 },
  { sport: "palestra", ago: 1, minutes: 65, exercises: [
    { name: "Panca piana", sets: 4, reps: 8, kg: 62.5 },
    { name: "Rematore", sets: 4, reps: 10, kg: 40 },
    { name: "Trazioni", sets: 3, reps: 6, kg: 0 },
  ] },
  { sport: "nuoto", ago: 3, minutes: 45, distance: 1500 },
  { sport: "palestra", ago: 4, minutes: 60, exercises: [
    { name: "Squat", sets: 5, reps: 5, kg: 90 },
    { name: "Stacco", sets: 3, reps: 5, kg: 110 },
  ] },
  { sport: "padel", ago: 6, minutes: 90 },
  { sport: "corsa", ago: 8, minutes: 41, distance: 7.5 },
  { sport: "palestra", ago: 9, minutes: 55, exercises: [{ name: "Panca piana", sets: 4, reps: 8, kg: 60 }] },
].map(({ ago, ...workout }, index) => ({
  id: `w${index + 1}`,
  date: day(ago),
  distance: null,
  notes: "",
  exercises: [],
  createdAt: daysAgo(ago).toISOString(),
  ...workout,
}));

// Un obiettivo di risparmio già avviato, in centesimi
export const sampleSavings = [
  {
    id: "s1",
    name: "Vacanza in Portogallo",
    target: 120000,
    deposits: [
      { id: "d1", amount: 20000, date: day(40) },
      { id: "d2", amount: 15000, date: day(18) },
      { id: "d3", amount: 7000, date: day(2) },
    ],
    createdAt: daysAgo(40).toISOString(),
  },
];
