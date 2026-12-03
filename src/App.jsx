import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { clearAllData, loadBackgroundImage, loadData, normalizeData, saveBackgroundImage, saveData } from "./storage/storage";
import { appFetch } from "./desktop";
import UpdateNotice from "./components/UpdateNotice";
import { consentRecord, hasConsent } from "./logic/consent";
import { ConsentDialog, LegalLink, LegalViewer } from "./components/legal/Legal";
import { backupFilename, createBackup } from "./logic/backup";
import { shareFile } from "./logic/pdfExport";
import { compressImage } from "./logic/backgroundImage";
import { applyLowDay, minimumVersion } from "./logic/rescue";
import { energyLimits } from "./logic/energy";
import { reviewWeekStart } from "./logic/review";
import { externalBusy, normalizeCalendarUrl, parseIcs } from "./logic/icsImport";
import { evaluateAchievements } from "./logic/achievements";
import { setLanguage, t } from "./i18n";
import { buildFromTemplates } from "./data/templates";
import {
  addActivity,
  setActivityEnergy,
  updateActivity,
  setActivityType,
  deleteActivity,
  findActivityByName,
  setFocus,
  parkActivity,
  resumeActivity,
} from "./logic/activities";
import {
  addBlock,
  addBlocks,
  deleteBlock,
  deleteSeries,
  updateBlock,
} from "./logic/blocks";
import { incrementCardStat } from "./logic/cards";
import { addReminder, toggleReminder, deleteReminder } from "./logic/reminders";
import { addJob, clearDoneJobs, deleteJob, postponeJob, toggleJob, updateJob } from "./logic/jobs";
import { addFolder, deleteFolder, moveToFolder, renameFolder, unfile } from "./logic/folders";
import { addWorkout, deleteWorkout } from "./logic/sports";
import { addSaving, deleteSaving, deposit, formatMoney, savedAmount } from "./logic/savings";
import { addThought, removeThought, thoughtToActivityName } from "./logic/inbox";
import QuickCapture from "./components/inbox/QuickCapture";
import { toDateString, weekDates } from "./logic/dates";
import { minutesOfDay, timeToMinutes } from "./logic/time";
import { calculateProgress } from "./logic/progress";
import { AURA, resolveBlockDone } from "./logic/aura";
import { planWeek } from "./logic/planner";
import { copyPreviousWeek } from "./logic/calendar";
import {
  createFocus,
  pauseFocus,
  resumeFocus,
  settleFocus,
  MIN_SAVED_MINUTES,
} from "./logic/focus";
import {
  createMandala,
  resolveActionToggle,
  setActionText,
  setPillarTitle,
} from "./logic/mandala";
import { useNow } from "./hooks/useNow";
import { useHueWave } from "./hooks/useHueWave";
import Background from "./components/Background";
import TopBar from "./components/TopBar";
import { CALM_VIEWS, VIEWS } from "./logic/views";
import TodayView from "./components/TodayView";
import GoalsView from "./components/goals/GoalsView";
import FocusMode from "./components/FocusMode";
import Nudges from "./components/Nudges";
import { useBlockAlerts } from "./hooks/useBlockAlerts";
import { useAppearance } from "./hooks/useAppearance";

// Calendario e Attività arrivano in pezzi separati: l'avvio scarica meno codice.
// Appena il browser è libero li precarichiamo, così il primo cambio di sezione è istantaneo.
const loadCalendar = () => import("./components/calendar/CalendarView");
const loadActivities = () => import("./components/activities/ActivitiesView");
const CalendarView = lazy(loadCalendar);
const WeeklyReview = lazy(() => import("./components/review/WeeklyReview"));
const Onboarding = lazy(() => import("./components/onboarding/Onboarding"));
const ActivitiesView = lazy(loadActivities);
import Announcer from "./components/Announcer";
import Toast from "./components/Toast";
import CalmShell from "./components/dashboard/CalmShell";
import "./App.css";

const HISTORY_LIMIT = 30;

function isTypingTarget(target) {
  return ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName) || target.isContentEditable;
}

function App() {
  const [data, setData] = useState(loadData);
  const [backgroundImage, setBackgroundImage] = useState(loadBackgroundImage);
  const [nudges, setNudges] = useState([]);
  const [reviewWeek, setReviewWeek] = useState(null);

  useEffect(() => {
    const idle = window.requestIdleCallback || ((callback) => setTimeout(callback, 1500));
    idle(() => {
      loadCalendar();
      loadActivities();
    });
  }, []);
  const [view, setView] = useState("today");
  const [calmView, setCalmView] = useState("dashboard");
  const [isFocusOpen, setIsFocusOpen] = useState(false);
  const [isCaptureOpen, setIsCaptureOpen] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const [toast, setToast] = useState(null);
  const historyRef = useRef([]);
  const now = useNow();
  const today = toDateString(now);
  const highImpact = Boolean(data.settings.highImpact);

  // La lingua va impostata prima che i figli disegnino i loro testi
  setLanguage(data.settings.language);
  useAppearance(data.settings);
  useHueWave({ ...data.settings, wave: highImpact && data.settings.wave });

  useEffect(() => {
    saveData(data);
  }, [data]);

  // ---- Storia per annullare (Ctrl+Z) ----

  function snapshot() {
    historyRef.current = [...historyRef.current.slice(-(HISTORY_LIMIT - 1)), data];
  }

  function commit(update, { record = true } = {}) {
    if (record) {
      snapshot();
    }
    setData(update);
  }

  function updateField(field, update, options) {
    commit((current) => ({ ...current, [field]: update(current[field]) }), options);
  }

  function undo() {
    const previous = historyRef.current.pop();
    if (!previous) {
      showToast("Niente da annullare");
      return;
    }
    // Ripristina solo i contenuti: impostazioni, carte del feed, chat e focus restano come sono.
    setData((current) => ({
      ...current,
      activities: previous.activities,
      blocks: previous.blocks,
      reminders: previous.reminders,
      jobs: previous.jobs,
      folders: previous.folders,
      workouts: previous.workouts,
      savings: previous.savings,
      mandala: previous.mandala,
      aura: previous.aura,
    }));
    showToast("Modifica annullata");
  }

  function showToast(message, undoable = false) {
    setToast({ id: Date.now(), message, undo: undoable });
  }

  // ---- Annunci full gas ----

  function announce(list) {
    if (!highImpact || !data.settings.fullGas || list.length === 0) {
      return;
    }
    const stamped = list.map((item, index) => ({ ...item, id: `${Date.now()}-${index}` }));
    // Gli annunci piccoli in coda si sostituiscono a vicenda: se spunti tante cose di fila
    // non resti a guardare dieci annunci uno dopo l'altro.
    setAnnouncements((current) =>
      stamped.reduce((queue, item) => {
        const last = queue[queue.length - 1];
        if (item.size === "small" && queue.length > 1 && last.size === "small") {
          return [...queue.slice(0, -1), item];
        }
        return [...queue, item];
      }, current)
    );
  }

  function nextAnnouncement() {
    setAnnouncements((current) => current.slice(1));
  }

  // ---- Blocchi ----

  function setBlockDoneWithRewards(blockId, done) {
    const result = resolveBlockDone({
      blocks: data.blocks,
      activities: data.activities,
      blockId,
      done,
      today,
      now: new Date(),
    });
    commit((current) => ({
      ...current,
      blocks: result.nextBlocks,
      aura: Math.max(current.aura + result.auraDelta, 0),
    }));
    announce(result.announcements);
  }

  function toggleBlock(blockId) {
    const block = data.blocks.find((item) => item.id === blockId);
    if (block) {
      setBlockDoneWithRewards(blockId, !block.done);
    }
  }

  function createBlocks(drafts) {
    updateField("blocks", (blocks) => addBlocks(blocks, drafts));
    if (drafts.length > 1) {
      showToast(`${drafts.length} blocchi creati`, true);
    }
  }

  function removeBlock(blockId) {
    updateField("blocks", (blocks) => deleteBlock(blocks, blockId));
    showToast("Blocco eliminato", true);
  }

  function removeSeries(seriesId) {
    const count = data.blocks.filter((block) => block.seriesId === seriesId).length;
    updateField("blocks", (blocks) => deleteSeries(blocks, seriesId));
    showToast(`Serie eliminata: ${count} blocchi`, true);
  }

  function handlePlanWeek(weekStart) {
    const { created, unplaced } = planWeek(data.activities, data.blocks, weekStart, new Date(), {
      limits: energyLimits(data.settings),
      skipDates: data.lowDays || [],
      busy: externalBusy(data.calendars),
    });
    if (created.length === 0) {
      showToast(unplaced > 0 ? "Non ci sono buchi liberi per le sessioni mancanti" : "Niente da pianificare");
      return;
    }
    updateField("blocks", (blocks) => addBlocks(blocks, created));
    const leftover = unplaced > 0 ? `, ${unplaced} non entrano` : "";
    showToast(`${created.length} sessioni piazzate${leftover}`, true);
    announce([{ title: "Settimana pianificata", sub: `${created.length} sessioni nei buchi liberi`, tone: "planned" }]);
  }

  function handleCopyWeek(weekStart) {
    const copies = copyPreviousWeek(data.blocks, weekStart);
    if (copies.length === 0) {
      showToast("La settimana prima è vuota o già copiata");
      return;
    }
    updateField("blocks", (blocks) => addBlocks(blocks, copies));
    showToast(`${copies.length} blocchi copiati dalla settimana prima`, true);
  }

  // ---- Promemoria dei blocchi ----

  useBlockAlerts({
    blocks: data.blocks,
    activities: data.activities,
    enabled: data.settings.blockAlerts,
    minutesBefore: data.settings.alertMinutes,
    // Un avviso nuovo dello stesso blocco sostituisce il vecchio; al massimo tre in vista
    onAlerts: (alerts) =>
      setNudges((current) => {
        const fresh = new Set(alerts.map((alert) => alert.block.id));
        return [...current.filter((nudge) => !fresh.has(nudge.block.id)), ...alerts].slice(-3);
      }),
  });

  function dismissNudge(key) {
    setNudges((current) => current.filter((nudge) => nudge.key !== key));
  }

  // ---- Onboarding ----

  function finishOnboarding({ mode, templates, name, settings, planFirstWeek }) {
    commit(
      (current) => {
        let next = { ...current, onboarded: true, consent: consentRecord(), settings: { ...current.settings, ...settings, userName: name } };
        if (mode !== "sample") {
          const built = mode === "templates" ? buildFromTemplates(templates, current.settings.language) : null;
          next = {
            ...next,
            activities: built ? built.activities : [],
            cards: built ? built.cards : [],
            blocks: [],
            jobs: [],
            folders: [],
            workouts: [],
            savings: [],
          };
        }
        if (planFirstWeek) {
          const now = new Date();
          const { created } = planWeek(next.activities, next.blocks, weekDates(toDateString(now))[0], now, {
            limits: energyLimits(next.settings),
          });
          next = { ...next, blocks: addBlocks(next.blocks, created) };
        }
        return next;
      },
      { record: false }
    );
  }

  // ---- Traguardi ----

  // Quando un traguardo viene raggiunto lo segniamo con la data e lo festeggiamo una volta sola.
  useEffect(() => {
    const fresh = evaluateAchievements(data, new Date()).filter((item) => item.reached && !item.unlockedAt);
    if (fresh.length === 0) {
      return;
    }
    const stamp = new Date().toISOString();
    setData((current) => ({
      ...current,
      achievements: {
        ...(current.achievements || {}),
        ...Object.fromEntries(fresh.map((item) => [item.id, stamp])),
      },
    }));
    const firstLook = Object.keys(data.achievements || {}).length === 0 && fresh.length > 1;
    announce(
      firstLook
        ? [{ title: `${fresh.length} traguardi`, sub: "Già raggiunti: li trovi nella sezione Attività", tone: "done", size: "big" }]
        : fresh.map((item) => ({ title: item.title, sub: item.text, tone: "done", size: "big" }))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.blocks, data.reviews, data.lowDays, data.counters]);

  // ---- Calendari esterni ----

  async function fetchCalendar(url) {
    let response;
    try {
      response = await appFetch(normalizeCalendarUrl(url));
    } catch {
      throw new Error(
        "Il calendario non si lascia leggere dal browser (succede con Google e iCloud): scarica il file .ics e importalo"
      );
    }
    if (!response.ok) {
      throw new Error(`Il link non risponde (errore ${response.status}): controlla che sia l'indirizzo .ics pubblico`);
    }
    return parseIcs(await response.text());
  }

  function saveCalendar(calendar) {
    commit(
      (current) => ({
        ...current,
        calendars: [...(current.calendars || []).filter((item) => item.id !== calendar.id), calendar],
      }),
      { record: false }
    );
  }

  const calendarActions = {
    importFile: async (file) => {
      const parsed = parseIcs(await file.text());
      saveCalendar({
        id: crypto.randomUUID(),
        name: parsed.name || file.name.replace(/\.ics$/i, ""),
        url: null,
        importedAt: new Date().toISOString(),
        events: parsed.events,
      });
      showToast(`${parsed.events.length} impegni importati`);
    },
    importUrl: async (url) => {
      const parsed = await fetchCalendar(url);
      saveCalendar({
        id: crypto.randomUUID(),
        name: parsed.name || new URL(normalizeCalendarUrl(url)).hostname,
        url: normalizeCalendarUrl(url),
        importedAt: new Date().toISOString(),
        events: parsed.events,
      });
      showToast(`${parsed.events.length} impegni importati`);
    },
    refresh: async (calendar) => {
      const parsed = await fetchCalendar(calendar.url);
      saveCalendar({ ...calendar, events: parsed.events, importedAt: new Date().toISOString() });
    },
    remove: (id) =>
      commit((current) => ({ ...current, calendars: (current.calendars || []).filter((item) => item.id !== id) })),
  };

  // I calendari collegati via link si aggiornano da soli all'apertura, se l'ultimo aggiornamento ha più di 6 ore
  useEffect(() => {
    const stale = (data.calendars || []).filter(
      (calendar) => calendar.url && Date.now() - new Date(calendar.importedAt).getTime() > 6 * 3600000
    );
    stale.forEach((calendar) => calendarActions.refresh(calendar).catch(() => {}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Sfondo personalizzato ----

  function setSetting(key, value) {
    commit((current) => ({ ...current, settings: { ...current.settings, [key]: value } }), { record: false });
  }

  async function pickBackground(file) {
    try {
      const dataUrl = await compressImage(file);
      if (!saveBackgroundImage(dataUrl)) {
        showToast("Non c'è spazio nel browser per questa foto: provane una più piccola");
        return;
      }
      setBackgroundImage(dataUrl);
      setSetting("background", "image");
    } catch (error) {
      showToast(error.message || "Non riesco ad aprire questa immagine");
    }
  }

  function removeBackground() {
    saveBackgroundImage(null);
    setBackgroundImage(null);
    setSetting("background", "lava");
  }

  // ---- Backup ----

  async function exportBackup() {
    const backup = createBackup(data, backgroundImage);
    const blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
    try {
      await shareFile(blob, backupFilename(today), t("Backup di LowCor"));
    } catch {
      showToast("Non sono riuscito a salvare il backup, riprova");
    }
  }

  // Sostituisce tutti i dati con quelli del backup; resta annullabile (tranne lo sfondo)
  function restoreBackup(backup) {
    commit(() => normalizeData(backup.data));
    if (backup.backgroundImage && saveBackgroundImage(backup.backgroundImage)) {
      setBackgroundImage(backup.backgroundImage);
    }
    showToast("Backup ripristinato", true);
  }

  async function deleteAllData() {
    await clearAllData();
    window.location.reload();
  }

  // ---- Attività ----

  // Elimina l'attività insieme ai suoi blocchi: resta annullabile con Ctrl+Z o dal toast.
  function removeActivity(activityId) {
    const activity = data.activities.find((item) => item.id === activityId);
    commit((current) => ({
      ...current,
      activities: deleteActivity(current.activities, activityId),
      blocks: current.blocks.filter((block) => block.activityId !== activityId),
    }));
    if (activity) {
      showToast(`${activity.name} eliminata`, true);
    }
  }

  function changeActivityType(activityId, type) {
    updateField("activities", (activities) => setActivityType(activities, activityId, type));
    const activity = data.activities.find((item) => item.id === activityId);
    if (activity) {
      showToast(
        type === "fixed" ? `${activity.name} ora è non negoziabile` : `${activity.name} ora è una passione`,
        true
      );
    }
  }

  // Trova l'attività per nome o la crea, e restituisce attività aggiornate e id.
  function ensureActivity(activities, name, goal) {
    const existing = findActivityByName(activities, name);
    if (existing) {
      return { activities, activityId: existing.id };
    }
    const activityId = crypto.randomUUID();
    return {
      activityId,
      activities: addActivity(activities, { id: activityId, name, type: "passion", ...goal }),
    };
  }

  // ---- Cartelle e sport ----

  function createFolder(name) {
    const result = addFolder(data.folders || [], name);
    if (!result.id) {
      showToast(name.trim() ? "C'è già una cartella con questo nome" : "Dai un nome alla cartella");
      return null;
    }
    updateField("folders", () => result.folders);
    return result.id;
  }

  function removeFolder(folderId) {
    const folder = (data.folders || []).find((item) => item.id === folderId);
    commit((current) => ({
      ...current,
      folders: deleteFolder(current.folders || [], folderId),
      jobs: unfile(current.jobs || [], folderId),
      reminders: unfile(current.reminders || [], folderId),
    }));
    if (folder) {
      showToast(`Cartella ${folder.name} eliminata, le sue cose restano senza cartella`, true);
    }
  }

  function saveWorkout(draft) {
    const next = addWorkout(data.workouts || [], draft);
    if (next === (data.workouts || [])) {
      showToast("Scegli lo sport e quanti minuti è durato");
      return false;
    }
    updateField("workouts", () => next);
    showToast("Allenamento salvato", true);
    return true;
  }

  function createSaving(draft) {
    const { savings, id } = addSaving(data.savings || [], draft);
    if (!id) {
      showToast("Scrivi per cosa risparmi e quanto vuoi mettere da parte");
      return null;
    }
    updateField("savings", () => savings);
    showToast("Obiettivo di risparmio creato", true);
    return id;
  }

  function depositSaving(savingId, amount) {
    const saving = (data.savings || []).find((item) => item.id === savingId);
    if (!saving) {
      return;
    }
    const before = savedAmount(saving);
    updateField("savings", (savings) => deposit(savings || [], savingId, amount));
    showToast(
      before < saving.target && before + amount >= saving.target
        ? `Ce l'hai fatta: ${saving.name} è pieno`
        : `${formatMoney(amount)} nel salvadanaio`,
      true,
    );
  }

  // ---- Pensieri da smistare ----

  function captureThought(text) {
    updateField("inbox", (inbox) => addThought(inbox, text));
    showToast("Messo da parte in “Da smistare”", true);
  }

  function thoughtToReminder(thought) {
    commit((current) => ({
      ...current,
      inbox: removeThought(current.inbox, thought.id),
      reminders: addReminder(current.reminders, thought.text),
    }));
    showToast("Ora è un promemoria", true);
  }

  function thoughtToJob(thought) {
    commit((current) => ({
      ...current,
      inbox: removeThought(current.inbox, thought.id),
      jobs: addJob(current.jobs, { title: thoughtToActivityName(thought.text), notes: thought.text }),
    }));
    showToast("Ora è tra le cose da fare una volta", true);
  }

  function thoughtToActivity(thought) {
    const name = thoughtToActivityName(thought.text);
    commit((current) => ({
      ...current,
      inbox: removeThought(current.inbox, thought.id),
      activities: ensureActivity(current.activities, name, { amount: 1, period: "week" }).activities,
    }));
    showToast(`${name} è tra le tue attività`, true);
  }

  // ---- Schema 9×9 ----

  function toggleMandalaAction(pillarIndex, actionIndex) {
    const result = resolveActionToggle(data.mandala, pillarIndex, actionIndex);
    commit((current) => ({
      ...current,
      mandala: result.next,
      aura: Math.max(current.aura + result.auraDelta, 0),
    }));
    announce(result.announcements);
  }

  function clearMandala() {
    updateField("mandala", () => createMandala());
    showToast("Schema svuotato", true);
  }

  // ---- Focus ----

  function startFocus(options) {
    commit((current) => ({ ...current, focus: createFocus(options) }), { record: false });
    setIsFocusOpen(true);
  }

  function focusBlock(block) {
    const minutes = Math.max(timeToMinutes(block.end) - minutesOfDay(new Date()), MIN_SAVED_MINUTES);
    startFocus({ activityId: block.activityId, blockId: block.id, minutes });
  }

  function finishFocus(completed) {
    const session = data.focus;
    setIsFocusOpen(false);
    if (!session) {
      return;
    }

    const result = settleFocus(session, data.blocks, Date.now());
    if (!result.saved) {
      commit((current) => ({ ...current, focus: null }), { record: false });
      showToast(`Sessione troppo breve: sotto i ${MIN_SAVED_MINUTES} minuti non viene salvata`);
      return;
    }

    const activity = data.activities.find((item) => item.id === session.activityId);
    let aura = result.aura;
    const list = [
      {
        title: completed ? "Focus completato" : "Sessione salvata",
        sub: `${result.minutes} minuti su ${activity ? activity.name : "focus"}`,
        aura: result.aura,
        tone: "focus",
      },
    ];

    if (activity) {
      const before = calculateProgress(activity, data.blocks, new Date());
      const after = calculateProgress(activity, result.blocks, new Date());
      if (!before.completed && after.completed) {
        aura += AURA.goal;
        list.push({
          title: "Obiettivo centrato",
          sub: `${activity.name}, ${after.done} su ${after.target}`,
          aura: AURA.goal,
          tone: "done",
        });
      }
    }

    commit((current) => ({
      ...current,
      focus: null,
      blocks: result.blocks,
      aura: current.aura + aura,
    }));
    announce(list);
  }

  // ---- Scorciatoie globali ----

  useEffect(() => {
    function handleKey(event) {
      if (isTypingTarget(event.target)) {
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        undo();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]") || isFocusOpen) {
        return;
      }
      const viewIndex = Number(event.key) - 1;
      const views = highImpact ? VIEWS : CALM_VIEWS;
      if (event.key.toLowerCase() === "f") {
        setIsFocusOpen(true);
      } else if (event.key.toLowerCase() === "q") {
        event.preventDefault();
        setIsCaptureOpen(true);
      } else if (views[viewIndex]) {
        (highImpact ? setView : setCalmView)(views[viewIndex].id);
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  });

  const actions = {
    addBlock: (block) => updateField("blocks", (blocks) => addBlock(blocks, block)),
    createBlocks,
    updateBlock: (id, changes) => updateField("blocks", (blocks) => updateBlock(blocks, id, changes)),
    moveBlock: (id, changes) => updateField("blocks", (blocks) => updateBlock(blocks, id, changes)),
    toggleBlock,
    deleteBlock: removeBlock,
    deleteSeries: removeSeries,
    planWeek: handlePlanWeek,
    copyWeek: handleCopyWeek,
    focusBlock,
    openCapture: () => setIsCaptureOpen(true),
    thoughtToReminder,
    thoughtToActivity,
    thoughtToJob,
    deleteThought: (thought) => updateField("inbox", (inbox) => removeThought(inbox, thought.id)),
    addActivity: (activity) => updateField("activities", (activities) => addActivity(activities, activity)),
    parkActivity: (id, note) => updateField("activities", (activities) => parkActivity(activities, id, note)),
    resumeActivity: (id) => updateField("activities", (activities) => resumeActivity(activities, id)),
    updateActivity: (id, changes) =>
      updateField("activities", (activities) => updateActivity(activities, id, changes)),
    setActivityType: changeActivityType,
    calendars: calendarActions,
    rescueBlock: (id, slot) => {
      commit((current) => ({
        ...current,
        blocks: updateBlock(current.blocks, id, slot),
        counters: { ...(current.counters || {}), rescued: ((current.counters || {}).rescued || 0) + 1 },
      }));
      showToast("Rimesso in agenda", true);
    },
    openReview: (weekStart) => setReviewWeek(weekStart || reviewWeekStart(new Date())),
    completeReview: (weekStart, answers) => {
      const firstTime = !(data.reviews || {})[weekStart];
      commit((current) => ({
        ...current,
        reviews: { ...(current.reviews || {}), [weekStart]: { ...answers, doneAt: new Date().toISOString() } },
        aura: current.aura + (firstTime ? AURA.review : 0),
      }));
      announce([
        { title: "Settimana chiusa", sub: firstTime ? `+${AURA.review} aura, si riparte lunedì` : "Si riparte lunedì", tone: "done", size: "big" },
      ]);
    },
    releaseBlock: (id) => {
      updateField("blocks", (blocks) => updateBlock(blocks, id, { released: true }));
      showToast("Lasciato andare. Si va avanti.", true);
    },
    shortenBlock: (id) => {
      const block = data.blocks.find((item) => item.id === id);
      if (block) {
        updateField("blocks", (blocks) => updateBlock(blocks, id, minimumVersion(block)));
        showToast("Versione minima: anche 15 minuti contano", true);
      }
    },
    setLowDay: (date, on) => {
      commit((current) => ({
        ...current,
        lowDays: on
          ? [...new Set([...(current.lowDays || []), date])]
          : (current.lowDays || []).filter((item) => item !== date),
        blocks: applyLowDay(current.blocks, current.activities, date, on),
      }));
    },
    setSetting,
    deleteActivity: removeActivity,
    setActivityEnergy: (id, energy) =>
      updateField("activities", (activities) => setActivityEnergy(activities, id, energy)),
    setFocusActivity: (id) => updateField("activities", (activities) => setFocus(activities, id)),
    viewCard: (id) => updateField("cards", (cards) => incrementCardStat(cards, id, "views"), { record: false }),
    completeCard: (id) =>
      updateField("cards", (cards) => incrementCardStat(cards, id, "completed"), { record: false }),
    skipCard: (id) => updateField("cards", (cards) => incrementCardStat(cards, id, "skipped"), { record: false }),
    addReminder: (text, folderId = null) =>
      updateField("reminders", (reminders) => addReminder(reminders, text, folderId)),
    toggleReminder: (id) => updateField("reminders", (reminders) => toggleReminder(reminders, id)),
    deleteReminder: (id) => updateField("reminders", (reminders) => deleteReminder(reminders, id)),
    addJob: (draft) => updateField("jobs", (jobs) => addJob(jobs, draft)),
    updateJob: (id, changes) => updateField("jobs", (jobs) => updateJob(jobs, id, changes)),
    moveJob: (id, folderId) => updateField("jobs", (jobs) => moveToFolder(jobs, id, folderId)),
    moveReminder: (id, folderId) => updateField("reminders", (reminders) => moveToFolder(reminders, id, folderId)),
    createFolder,
    renameFolder: (id, name) => updateField("folders", (folders) => renameFolder(folders || [], id, name)),
    deleteFolder: removeFolder,
    saveWorkout,
    deleteWorkout: (id) => {
      updateField("workouts", (workouts) => deleteWorkout(workouts || [], id));
      showToast("Allenamento eliminato", true);
    },
    createSaving,
    depositSaving,
    deleteSaving: (id) => {
      updateField("savings", (savings) => deleteSaving(savings || [], id));
      showToast("Obiettivo di risparmio eliminato", true);
    },
    openFocus: () => setIsFocusOpen(true),
    toggleJob: (id) => updateField("jobs", (jobs) => toggleJob(jobs, id)),
    deleteJob: (id) => updateField("jobs", (jobs) => deleteJob(jobs, id)),
    postponeJob: (id, date) => updateField("jobs", (jobs) => postponeJob(jobs, id, date)),
    clearDoneJobs: () => updateField("jobs", clearDoneJobs),
    setMandala: (update) => updateField("mandala", update),
    setPillarTitle: (index, title) => updateField("mandala", (mandala) => setPillarTitle(mandala, index, title)),
    setActionText: (pillarIndex, actionIndex, text) =>
      updateField("mandala", (mandala) => setActionText(mandala, pillarIndex, actionIndex, text)),
    toggleAction: toggleMandalaAction,
    applyMandala: (update) => updateField("mandala", update, { record: false }),
    snapshot,
    clearMandala,
    notify: (message) => showToast(message),
  };

  let page = null;
  if (view === "today") {
    page = <TodayView data={data} now={now} today={today} actions={actions} />;
  } else if (view === "activities") {
    page = <ActivitiesView data={data} now={now} actions={actions} />;
  } else if (view === "calendar") {
    page = <CalendarView data={data} now={now} actions={actions} />;
  }

  const settingsProps = {
    settings: data.settings,
    onSettingsChange: (settings) => commit((current) => ({ ...current, settings }), { record: false }),
    backgroundImage,
    onPickBackground: pickBackground,
    onRemoveBackground: removeBackground,
    onExportBackup: exportBackup,
    onRestoreBackup: restoreBackup,
    consent: data.consent,
    onDeleteAll: deleteAllData,
  };

  // Dashboard minimal: le sezioni grandi sono le stesse dell'interfaccia alto impatto, ridipinte dal tema
  const calmPages = {
    calendar: () => <CalendarView data={data} now={now} actions={actions} />,
    activities: () => <ActivitiesView data={data} now={now} actions={actions} />,
    goals: () => <GoalsView mandala={data.mandala} actions={actions} hidden={false} />,
  };

  return (
    <>
      {highImpact ? (
        <>
          <Background
            animated={data.settings.lava}
            image={data.settings.background === "image" ? backgroundImage : null}
            dim={data.settings.backgroundDim}
          />

          <div className="app">
            <TopBar
              view={view}
              onViewChange={setView}
              aura={data.aura}
              hasFocus={Boolean(data.focus)}
              onOpenFocus={() => setIsFocusOpen(true)}
              onCapture={() => setIsCaptureOpen(true)}
              {...settingsProps}
            />

            <main className="app-main">
              {page && (
                <div key={view} className="app-page">
                  <Suspense fallback={null}>{page}</Suspense>
                </div>
              )}
              {view === "goals" && <GoalsView mandala={data.mandala} actions={actions} hidden={false} />}
            </main>

            <footer className="app-footer">
              <p>{t("© {year} LowCor · software libero, GPL 3", { year: now.getFullYear() })}</p>
              <p className="app-footer-note">
                {t("I tuoi dati restano su questo dispositivo.")}{" "}
                <LegalLink page="privacy" /> · <LegalLink page="terms" />
              </p>
            </footer>
          </div>
        </>
      ) : (
        <CalmShell
          view={calmView}
          onViewChange={setCalmView}
          data={data}
          now={now}
          today={today}
          actions={actions}
          pages={calmPages}
          hasFocus={Boolean(data.focus)}
          onCapture={() => setIsCaptureOpen(true)}
          {...settingsProps}
        />
      )}

      <FocusMode
        focus={data.focus}
        isOpen={isFocusOpen}
        activities={data.activities}
        blocks={data.blocks}
        onStart={startFocus}
        onPause={() => commit((current) => ({ ...current, focus: pauseFocus(current.focus) }), { record: false })}
        onResume={() => commit((current) => ({ ...current, focus: resumeFocus(current.focus) }), { record: false })}
        onFinish={finishFocus}
        sound={data.settings}
        onSoundChange={setSetting}
        onCancel={() => {
          commit((current) => ({ ...current, focus: null }), { record: false });
          setIsFocusOpen(false);
          showToast("Sessione annullata");
        }}
        onOpen={() => setIsFocusOpen(true)}
        onClose={() => setIsFocusOpen(false)}
      />

      {highImpact && <Announcer announcement={announcements[0] || null} onDone={nextAnnouncement} />}
      {!data.onboarded && (
        <Suspense fallback={null}>
          <Onboarding
            settings={data.settings}
            onLanguage={(language) => setSetting("language", language)}
            onFinish={finishOnboarding}
          />
        </Suspense>
      )}

      {data.onboarded && !hasConsent(data) && (
        <ConsentDialog onAccept={() => commit((current) => ({ ...current, consent: consentRecord() }), { record: false })} />
      )}
      <LegalViewer />
      <UpdateNotice enabled={data.settings.checkUpdates} />
      {isCaptureOpen && <QuickCapture onSave={captureThought} onClose={() => setIsCaptureOpen(false)} />}

      {reviewWeek && (
        <Suspense fallback={null}>
          <WeeklyReview
            data={data}
            now={now}
            weekStart={reviewWeek}
            actions={actions}
            onClose={() => setReviewWeek(null)}
          />
        </Suspense>
      )}

      <Nudges
        nudges={nudges}
        onDismiss={dismissNudge}
        onFocus={(nudge) => {
          dismissNudge(nudge.key);
          focusBlock(nudge.block);
        }}
        onDone={(nudge) => {
          dismissNudge(nudge.key);
          const block = data.blocks.find((item) => item.id === nudge.block.id);
          if (block && !block.done) {
            setBlockDoneWithRewards(block.id, true);
          }
        }}
      />
      <Toast
        toast={toast}
        onUndo={undo}
        onClose={() => setToast(null)}
      />
    </>
  );
}

export default App;
