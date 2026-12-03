import { useState } from "react";
import { getBlocksForDate } from "../../../logic/blocks";
import { minutesOfDay, timeToMinutes } from "../../../logic/time";
import { IconPlus, IconTarget } from "../../Icons";
import { t } from "../../../i18n";

// I blocchi di oggi in fila, con quello in corso segnato, e un modo rapido per aggiungerne uno
function Agenda({ data, now, today, actions, onOpenCalendar }) {
  const available = data.activities.filter((activity) => activity.status !== "parked");
  const [activityId, setActivityId] = useState("");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [error, setError] = useState("");
  const names = new Map(data.activities.map((activity) => [activity.id, activity.name]));
  const blocks = getBlocksForDate(data.blocks, today);
  const nowMinutes = minutesOfDay(now);

  function submit(event) {
    event.preventDefault();
    if (!activityId) {
      setError(t("Scegli un'attività per il blocco."));
      return;
    }
    if (start >= end) {
      setError(t("L'orario di fine deve venire dopo quello di inizio."));
      return;
    }
    setError("");
    actions.addBlock({ date: today, start, end, activityId });
  }

  return (
    <section className="widget widget--agenda" aria-labelledby="w-agenda">
      <header className="widget-head">
        <h2 id="w-agenda">{t("Oggi in agenda")}</h2>
        <span className="widget-count num">{blocks.length}</span>
        <button type="button" className="calm-text widget-tool" onClick={onOpenCalendar}>
          {t("Calendario")}
        </button>
      </header>

      {blocks.length === 0 ? (
        <p className="widget-empty">{t("Nessun blocco oggi. Aggiungine uno qui sotto o pianifica la settimana dal calendario.")}</p>
      ) : (
        <ol className="agenda">
          {blocks.map((block) => {
            const isNow = timeToMinutes(block.start) <= nowMinutes && nowMinutes < timeToMinutes(block.end);
            const name = names.get(block.activityId) || t("Attività eliminata");
            return (
              <li key={block.id} className={`agenda-row day-item ${isNow ? "agenda-row--now" : ""} ${block.done ? "agenda-row--done" : ""}`}>
                <input
                  type="checkbox"
                  className="calm-check"
                  checked={block.done}
                  onChange={() => actions.toggleBlock(block.id)}
                  aria-label={t("{name}, {start}-{end}", { name, start: block.start, end: block.end })}
                />
                <span className="agenda-time num">
                  {block.start}
                  <span>{block.end}</span>
                </span>
                <span className="agenda-name">
                  {name}
                  {isNow && <span className="calm-pill">{t("adesso")}</span>}
                </span>
                {!block.done && timeToMinutes(block.end) > nowMinutes && (
                  <button type="button" className="calm-icon" onClick={() => actions.focusBlock(block)} aria-label={t("Focus su {name}", { name })}>
                    <IconTarget />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <form className="agenda-form" onSubmit={submit}>
        <select className="calm-select" value={activityId} onChange={(event) => setActivityId(event.target.value)} aria-label={t("Attività del blocco")}>
          <option value="">{t("Attività…")}</option>
          {available.map((activity) => (
            <option key={activity.id} value={activity.id}>
              {activity.name}
            </option>
          ))}
        </select>
        <input type="time" className="calm-field" value={start} onChange={(event) => setStart(event.target.value)} aria-label={t("Inizio")} />
        <input type="time" className="calm-field" value={end} onChange={(event) => setEnd(event.target.value)} aria-label={t("Fine")} />
        <button type="submit" className="calm-icon calm-icon--solid" aria-label={t("Aggiungi blocco")}>
          <IconPlus />
        </button>
        {error && (
          <p className="calm-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}

export default Agenda;
