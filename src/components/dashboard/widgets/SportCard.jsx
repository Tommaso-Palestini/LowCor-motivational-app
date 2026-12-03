import { formatDate, weekDates } from "../../../logic/dates";
import { sportById, summarize, workoutDetail } from "../../../logic/sports";
import { formatDuration } from "../../../logic/time";
import { IconPlus } from "../../Icons";
import { plural, t } from "../../../i18n";

function SportCard({ workouts, today, onLog, onOpen }) {
  const week = summarize(workouts, weekDates(today));
  const top = week.bySport[0]?.minutes || 1;
  const recent = workouts.slice().sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 3);

  return (
    <section className="widget widget--sport" aria-labelledby="w-sport">
      <header className="widget-head">
        <h2 id="w-sport">{t("Sport")}</h2>
        <button type="button" className="calm-text widget-tool" onClick={onOpen}>
          {t("Storico")}
        </button>
        <button type="button" className="calm-button" onClick={onLog}>
          <IconPlus />
          {t("Registra allenamento")}
        </button>
      </header>

      <p className="sport-figure num">
        {week.minutes === 0 ? "0 min" : formatDuration(week.minutes)}
        <span>
          {week.sessions} {plural(week.sessions, "sessione", "sessioni")} {t("da lunedì")}
        </span>
      </p>

      {week.bySport.length === 0 ? (
        <p className="widget-empty">{t("Nessun allenamento questa settimana. Registra il primo: palestra, corsa, nuoto o quello che fai.")}</p>
      ) : (
        <ul className="bar-list">
          {week.bySport.map((entry, index) => (
            <li key={entry.sport} className={index === 0 ? "bar-list-top" : ""}>
              <span className="bar-list-label">
                {t(sportById(entry.sport)?.label || entry.sport)}
                <span className="num">
                  {formatDuration(entry.minutes)}, {entry.sessions}×
                </span>
              </span>
              <span className="bar-list-bar" style={{ "--ratio": entry.minutes / top }} aria-hidden="true" />
            </li>
          ))}
        </ul>
      )}

      {recent.length > 0 && (
        <ul className="sport-recent">
          {recent.map((workout) => (
            <li key={workout.id}>
              <span className="sport-recent-name">{t(sportById(workout.sport)?.label || workout.sport)}</span>
              <span className="sport-recent-detail">{workoutDetail(workout)}</span>
              <span className="sport-recent-date num">
                {workout.date === today ? t("oggi") : formatDate(workout.date, { day: "numeric", month: "short" })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default SportCard;
