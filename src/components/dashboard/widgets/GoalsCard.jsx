import { calculateProgress } from "../../../logic/progress";
import { t } from "../../../i18n";

// Le attività con un obiettivo: quante volte su quante, come una barra che si riempie
function GoalsCard({ activities, blocks, now, onOpen }) {
  const active = activities.filter((activity) => activity.status !== "parked");
  const rows = active.map((activity) => ({ activity, ...calculateProgress(activity, blocks, now) }));
  const reached = rows.filter((row) => row.completed).length;

  return (
    <section className="widget widget--goals" aria-labelledby="w-goals">
      <header className="widget-head">
        <h2 id="w-goals">{t("Obiettivi della settimana")}</h2>
        <span className="widget-count num">
          {reached}/{rows.length}
        </span>
        <button type="button" className="calm-text widget-tool" onClick={onOpen}>
          {t("Attività")}
        </button>
      </header>
      {rows.length === 0 ? (
        <p className="widget-empty">{t("Nessuna attività attiva. Creane una nella sezione Attività.")}</p>
      ) : (
        <ul className="goal-list">
          {rows.map(({ activity, done, target, completed }) => (
            <li key={activity.id} className={completed ? "goal--done" : ""}>
              <span className="goal-name">{activity.name}</span>
              <span className="goal-count num">
                {done}
                <span>
                  {" "}
                  {t("di")} {target} {activity.goal.period === "day" ? t("oggi") : t("in settimana")}
                </span>
              </span>
              <span
                className="goal-track"
                role="progressbar"
                aria-label={activity.name}
                aria-valuemin={0}
                aria-valuemax={target}
                aria-valuenow={Math.min(done, target)}
              >
                <span style={{ "--ratio": Math.min(done / Math.max(target, 1), 1) }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default GoalsCard;
