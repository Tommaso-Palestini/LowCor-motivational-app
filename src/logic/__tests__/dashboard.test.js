import { describe, expect, it } from "vitest";
import { addFolder, deleteFolder, inFolder, moveToFolder, renameFolder, unfile } from "../folders";
import { addWorkout, formatPace, pace, personalBests, summarize, workoutVolume } from "../sports";
import { dailySeries, moveWidget, niceTicks, resolveWidgets, setWidget, WIDGETS } from "../dashboard";
import { addJob } from "../jobs";

const NOW = new Date("2026-12-03T10:00:00");

describe("cartelle", () => {
  it("crea con nomi puliti, rifiuta vuoti e doppioni, rinomina ed elimina", () => {
    let { folders, id } = addFolder([], "  Casa   e  giardino ");
    expect(folders).toEqual([{ id, name: "Casa e giardino" }]);
    expect(addFolder(folders, "casa E giardino").id).toBeNull();
    expect(addFolder(folders, "   ").folders).toBe(folders);
    folders = addFolder(folders, "Lavoro").folders;
    expect(renameFolder(folders, id, "lavoro")).toBe(folders);
    expect(renameFolder(folders, id, "Casa")[0].name).toBe("Casa");
    expect(deleteFolder(folders, id).map((folder) => folder.name)).toEqual(["Lavoro"]);
  });

  it("filtra, sposta e libera le cose di una cartella eliminata", () => {
    const items = [
      { id: "a", folderId: "f1" },
      { id: "b", folderId: null },
      { id: "c" },
    ];
    expect(inFolder(items, "all")).toHaveLength(3);
    expect(inFolder(items, "none").map((item) => item.id)).toEqual(["b", "c"]);
    expect(inFolder(moveToFolder(items, "b", "f1"), "f1").map((item) => item.id)).toEqual(["a", "b"]);
    expect(unfile(items, "f1")[0].folderId).toBeNull();
  });

  it("le cose da fare tengono la cartella", () => {
    expect(addJob([], { title: "Bolletta", folderId: "f1" }, NOW)[0].folderId).toBe("f1");
    expect(addJob([], { title: "Bolletta" }, NOW)[0].folderId).toBeNull();
  });
});

describe("sport", () => {
  it("salva un allenamento pulito e scarta quelli senza sport o durata", () => {
    expect(addWorkout([], { sport: "boh", minutes: 30 }, NOW)).toEqual([]);
    expect(addWorkout([], { sport: "corsa", minutes: 0 }, NOW)).toEqual([]);
    const [run] = addWorkout([], { sport: "corsa", minutes: "33", distance: "6.04", exercises: [{ name: "x", sets: 1, reps: 1 }] }, NOW);
    expect(run).toMatchObject({ sport: "corsa", date: "2026-12-03", minutes: 33, distance: 6.04, exercises: [] });
    expect(formatPace(pace(run))).toBe("5'28\"");
    const [gym] = addWorkout([], { sport: "palestra", minutes: 60, distance: 5, exercises: [
      { name: " Panca piana ", sets: 4, reps: 8, kg: 70 },
      { name: "", sets: 3, reps: 10, kg: 20 },
      { name: "Trazioni", sets: 3, reps: 6, kg: 0 },
    ] }, NOW);
    expect(gym.distance).toBeNull();
    expect(gym.exercises.map((exercise) => exercise.name)).toEqual(["Panca piana", "Trazioni"]);
    expect(workoutVolume(gym)).toBe(4 * 8 * 70);
  });

  it("riassume i giorni scelti e trova i massimali", () => {
    const workouts = [
      { sport: "corsa", date: "2026-12-01", minutes: 30, distance: 5 },
      { sport: "corsa", date: "2026-12-02", minutes: 40, distance: 7 },
      { sport: "palestra", date: "2026-12-02", minutes: 60, distance: null, exercises: [{ name: "Squat", sets: 5, reps: 5, kg: 100 }] },
      { sport: "palestra", date: "2026-11-20", minutes: 50, distance: null, exercises: [{ name: "squat", sets: 3, reps: 3, kg: 110 }] },
    ];
    const week = summarize(workouts, ["2026-12-01", "2026-12-02", "2026-12-03"]);
    expect(week).toMatchObject({ sessions: 3, minutes: 130 });
    expect(week.bySport).toEqual([
      { sport: "corsa", sessions: 2, minutes: 70, distance: 12 },
      { sport: "palestra", sessions: 1, minutes: 60, distance: 0 },
    ]);
    expect(personalBests(workouts)).toEqual([{ name: "squat", kg: 110, reps: 3, date: "2026-11-20" }]);
  });
});

describe("dashboard", () => {
  it("completa la disposizione salvata e la riordina", () => {
    expect(resolveWidgets(null).map((item) => item.id)).toEqual(WIDGETS.map((widget) => widget.id));
    const saved = [{ id: "chart", span: 7, hidden: true }, { id: "sparito" }, { id: "chart" }];
    const list = resolveWidgets(saved);
    expect(list[0]).toEqual({ id: "chart", span: 12, hidden: true });
    expect(list).toHaveLength(WIDGETS.length);
    expect(moveWidget(list, "chart", -1)).toBe(list);
    expect(moveWidget(list, "chart", 1)[1].id).toBe("chart");
    expect(setWidget(list, "tasks", { span: 4 }).find((item) => item.id === "tasks").span).toBe(4);
  });

  it("somma per giorno tempo, sport e cose fatte", () => {
    const data = {
      blocks: [
        { date: "2026-12-03", start: "09:00", end: "10:30", done: true },
        { date: "2026-12-03", start: "11:00", end: "12:00", done: false },
        { date: "2026-11-01", start: "09:00", end: "10:00", done: true },
      ],
      workouts: [{ date: "2026-12-02", minutes: 45 }],
      jobs: [{ done: true, doneAt: new Date("2026-12-03T08:00:00").toISOString() }, { done: false }],
    };
    const time = dailySeries(data, "time", "2026-12-03", 3);
    expect(time).toEqual([
      { date: "2026-12-01", value: 0 },
      { date: "2026-12-02", value: 0 },
      { date: "2026-12-03", value: 90 },
    ]);
    expect(dailySeries(data, "sport", "2026-12-03", 3).map((day) => day.value)).toEqual([0, 45, 0]);
    expect(dailySeries(data, "tasks", "2026-12-03", 3).map((day) => day.value)).toEqual([0, 0, 1]);
  });

  it("tacche tonde sopra il massimo", () => {
    expect(niceTicks(0, { integer: true })).toEqual([0, 1]);
    expect(niceTicks(3, { integer: true })).toEqual([0, 1, 2, 3, 4]);
    expect(niceTicks(10, { integer: true })).toEqual([0, 5, 10, 15]);
    expect(niceTicks(90)).toEqual([0, 25, 50, 75, 100]);
    expect(niceTicks(270, { minutes: true })).toEqual([0, 120, 240, 360]);
  });
});
