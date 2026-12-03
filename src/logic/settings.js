export const defaultSettings = {
  language: "it",
  // false: dashboard minimal (marmo e neon). true: l'interfaccia "alto impatto" con lava, onda, aura e annunci
  highImpact: false,
  // Dashboard minimal: marmo "nero" o "bianco", tinta del neon, widget in ordine con la loro larghezza (colonne su 12)
  theme: "nero",
  neon: "ciano",
  widgets: null,
  // Aspetto: stile del testo, dimensione, contrasto, movimento
  font: "morbido",
  textSize: "medium",
  contrast: "normal",
  motion: "full",
  wave: true,
  waveSeconds: 90,
  hue: 290,
  lava: true,
  // "lava" o "image" (la foto scelta dall'utente); backgroundDim è quanto la scuriamo, in %
  background: "lava",
  backgroundDim: 55,
  // Nome per la copertina e la firma del PDF da condividere
  userName: "",
  // Cosa mostra "Mentre aspetti": "all", "micro-task" o "fact"
  feedFilter: "all",
  // Promemoria dei blocchi: prima dell'inizio, all'inizio e alla fine
  blockAlerts: true,
  alertMinutes: 5,
  fullGas: true,
  // Focus: rumore di sottofondo ("off", "brown", "pink", "white"), volume 0-100, suono di fine sessione
  focusSound: "off",
  focusVolume: 40,
  focusChime: true,
  // App desktop: all'avvio cerca una versione nuova su GitHub
  checkUpdates: true,
  // Oltre queste soglie un giorno è in "Rischio overload"
  energyMaxHigh: 3,
  energyMaxLoad: 10,
};

export const WAVE_START_HUE = 25;
