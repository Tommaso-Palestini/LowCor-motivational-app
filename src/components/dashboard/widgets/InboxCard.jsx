import { IconClose, IconPlus } from "../../Icons";
import { t } from "../../../i18n";

const ROWS = 4;

// I pensieri buttati lì con Q: si decide dopo se diventano cose da fare, promemoria o attività
function InboxCard({ inbox, actions }) {
  return (
    <section className="widget widget--inbox" aria-labelledby="w-inbox">
      <header className="widget-head">
        <h2 id="w-inbox">{t("Da smistare")}</h2>
        <span className="widget-count num">{inbox.length}</span>
        <button type="button" className="calm-text widget-tool" onClick={actions.openCapture}>
          <IconPlus />
          {t("Pensiero")}
        </button>
      </header>
      {inbox.length === 0 ? (
        <p className="widget-empty">{t("Testa sgombra. Premi Q quando ti viene in mente qualcosa: lo trovi qui.")}</p>
      ) : (
        <ul className="inbox-list">
          {inbox.slice(0, ROWS).map((thought) => (
            <li key={thought.id}>
              <p className="inbox-text">{thought.text}</p>
              <div className="inbox-actions">
                <span className="inbox-label">{t("Diventa")}</span>
                <button type="button" className="calm-chip" onClick={() => actions.thoughtToJob(thought)}>
                  {t("Cosa da fare")}
                </button>
                <button type="button" className="calm-chip" onClick={() => actions.thoughtToReminder(thought)}>
                  {t("Promemoria")}
                </button>
                <button type="button" className="calm-chip" onClick={() => actions.thoughtToActivity(thought)}>
                  {t("Attività")}
                </button>
                <button type="button" className="calm-icon" onClick={() => actions.deleteThought(thought)} aria-label={t("Butta via")}>
                  <IconClose />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {inbox.length > ROWS && <p className="widget-foot">{t("E altri {n}", { n: inbox.length - ROWS })}</p>}
    </section>
  );
}

export default InboxCard;
