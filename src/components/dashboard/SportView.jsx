import { useState } from "react";
import { addDays, formatDate, weekDates } from "../../logic/dates";
import { SPORTS, personalBests, sportById, summarize, workoutDetail } from "../../logic/sports";
import { formatDuration } from "../../logic/time";
import BarChart from "./widgets/BarChart";
import { formatMinutes } from "../../logic/dashboard";
import WorkoutDialog from "./WorkoutDialog";
import { IconClose, IconPlus } from "../Icons";
import { locale, plural, t } from "../../i18n";

const WEEKS = 8;
const HISTORY_ROWS = 12;

// La pagina dello sport: la settimana in numeri, otto settimane di minuti, lo storico e i massimali
function SportView({ workouts, today, actions }) {
  const [logging, setLogging] = useState(false);
  const [filter, setFilter] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const thisWeek = weekDates(today);
  const week = summarize(workouts, thisWeek);
  const lastWeek = summarize(workouts, weekDates(addDays(today, -7)));
  const practised = SPORTS.filter((sport) => workouts.some((workout) => workout.sport === sport.id));
  const filtered = filter === "all" ? workouts : workouts.filter((workout) => workout.sport === filter);
  const history = filtered.slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const bests = personalBests(workouts);
  const km = week.bySport.filter((entry) => sportById(entry.sport)?.unit === "km").reduce((sum, entry) => sum + entry.distance, 0);

  const weeks = Array.from({ length: WEEKS }, (_, index) => {
    const dates = weekDates(addDays(today, (index - WEEKS + 1) * 7));
    const summary = summarize(filtered, dates);
    return {
      key: dates[0],
      value: summary.minutes,
      current: index === WEEKS - 1,
      label: index === WEEKS - 1 ? t("questa") : formatDate(dates[0], { day: "numeric", month: "short" }),
      title: t("Settimana del {date}", { date: formatDate(dates[0], { day: "numeric", month: "long" }) }),
    };
  });

  const delta = week.minutes - lastWeek.minutes;
  const cells = [
    {
      label: t("Minuti in settimana"),
      value: week.minutes === 0 ? "0" : formatDuration(week.minutes),
      note:
        lastWeek.minutes === 0
          ? t("la settimana scorsa: 0")
          : t("{sign}{value} sulla settimana scorsa", { sign: delta >= 0 ? "+" : "−", value: formatDuration(Math.abs(delta)) || "0" }),
    },
    { label: t("Sessioni"), value: week.sessions, note: t("da lunedì") },
    { label: t("Chilometri"), value: km.toLocaleString(locale(), { maximumFractionDigits: 1 }), note: t("corsa, bici e camminata") },
    { label: t("Sport diversi"), value: week.bySport.length, note: week.bySport[0] ? t("più praticato: {name}", { name: t(sportById(week.bySport[0].sport).label) }) : t("ancora nessuno") },
  ];

  return (
    <div className="dash sport-view">
      <header className="dash-head">
        <div>
          <h1 className="dash-title">{t("Sport")}</h1>
          <p className="dash-finding">
            {week.sessions === 0
              ? t("Questa settimana non hai ancora registrato allenamenti.")
              : t("{n} {sessions} questa settimana, {time} in tutto.", {
                  n: week.sessions,
                  sessions: plural(week.sessions, "sessione", "sessioni"),
                  time: formatDuration(week.minutes),
                })}
          </p>
        </div>
        <div className="dash-actions">
          <button type="button" className="calm-button calm-button--primary" onClick={() => setLogging(true)}>
            <IconPlus />
            {t("Registra allenamento")}
          </button>
        </div>
      </header>

      <div className="dash-grid">
        <section className="dash-cell widget widget--kpis" style={{ "--span": 12 }} aria-label={t("La settimana in numeri")}>
          <dl className="kpis">
            {cells.map((cell) => (
              <div key={cell.label} className="kpi">
                <dt>{cell.label}</dt>
                <dd className="kpi-value num">{cell.value}</dd>
                <dd className="kpi-note">{cell.note}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="dash-cell widget" style={{ "--span": 12 }} aria-labelledby="s-weeks">
          <header className="widget-head">
            <h2 id="s-weeks">{t("Minuti per settimana")}</h2>
            <div className="folder-tabs widget-tool" role="group" aria-label={t("Sport da mostrare")}>
              <button type="button" className="folder-tab" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                {t("Tutti")}
              </button>
              {practised.map((sport) => (
                <button key={sport.id} type="button" className="folder-tab" aria-pressed={filter === sport.id} onClick={() => setFilter(sport.id)}>
                  {t(sport.label)}
                </button>
              ))}
            </div>
          </header>
          <BarChart rows={weeks} format={formatMinutes} integer minutes height={200} caption={t("Minuti di sport per settimana, ultime {n}", { n: WEEKS })} />
        </section>

        <section className="dash-cell widget" style={{ "--span": 8 }} aria-labelledby="s-history">
          <header className="widget-head">
            <h2 id="s-history">{t("Storico")}</h2>
            <span className="widget-count num">{history.length}</span>
          </header>
          {history.length === 0 ? (
            <p className="widget-empty">{t("Nessun allenamento registrato.")}</p>
          ) : (
            <table className="calm-table">
              <thead>
                <tr>
                  <th scope="col">{t("Giorno")}</th>
                  <th scope="col">{t("Sport")}</th>
                  <th scope="col">{t("Dettagli")}</th>
                  <th scope="col">
                    <span className="sr-only">{t("Azioni")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(showAll ? history : history.slice(0, HISTORY_ROWS)).map((workout) => (
                  <tr key={workout.id}>
                    <td className="date">{formatDate(workout.date, { weekday: "short", day: "numeric", month: "short" })}</td>
                    <td>{t(sportById(workout.sport)?.label || workout.sport)}</td>
                    <td>
                      {workoutDetail(workout)}
                      {workout.exercises?.length > 0 && (
                        <span className="table-sub">
                          {workout.exercises.map((exercise) => `${exercise.name} ${exercise.sets}×${exercise.reps}${exercise.kg ? ` ${exercise.kg} kg` : ""}`).join("; ")}
                        </span>
                      )}
                      {workout.notes && <span className="table-sub">{workout.notes}</span>}
                    </td>
                    <td className="table-action">
                      <button type="button" className="calm-icon" onClick={() => actions.deleteWorkout(workout.id)} aria-label={t("Elimina l'allenamento del {date}", { date: formatDate(workout.date, { day: "numeric", month: "long" }) })}>
                        <IconClose />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {history.length > HISTORY_ROWS && (
            <button type="button" className="calm-text widget-more" onClick={() => setShowAll((value) => !value)}>
              {showAll ? t("Mostra meno") : t("Mostra tutti ({n})", { n: history.length })}
            </button>
          )}
        </section>

        <section className="dash-cell widget" style={{ "--span": 4 }} aria-labelledby="s-bests">
          <header className="widget-head">
            <h2 id="s-bests">{t("Massimali in palestra")}</h2>
          </header>
          {bests.length === 0 ? (
            <p className="widget-empty">{t("Registra un allenamento in palestra con i chili: qui compare il carico più alto per ogni esercizio.")}</p>
          ) : (
            <table className="calm-table">
              <thead>
                <tr>
                  <th scope="col">{t("Esercizio")}</th>
                  <th scope="col" className="num">
                    {t("Kg")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {bests.map((best) => (
                  <tr key={best.name}>
                    <td>
                      {best.name}
                      <span className="table-sub">
                        {t("{reps} ripetizioni, {date}", { reps: best.reps, date: formatDate(best.date, { day: "numeric", month: "short" }) })}
                      </span>
                    </td>
                    <td className="num">{best.kg === 0 ? t("corpo libero") : best.kg.toLocaleString(locale())}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      {logging && (
        <WorkoutDialog
          workouts={workouts}
          today={today}
          onSave={(draft) => actions.saveWorkout(draft) && setLogging(false)}
          onClose={() => setLogging(false)}
        />
      )}
    </div>
  );
}

export default SportView;
