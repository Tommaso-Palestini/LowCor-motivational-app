import { useState } from "react";
import { inFolder } from "../../../logic/folders";
import { IconClose, IconPlus } from "../../Icons";
import { t } from "../../../i18n";

const ROWS = 6;

// Promemoria veloci (comprare il latte, chiamare la nonna), anche loro in cartelle
function RemindersCard({ reminders, folders, actions }) {
  const [filter, setFilter] = useState("all");
  const [text, setText] = useState("");
  const current = filter === "all" || filter === "none" || folders.some((folder) => folder.id === filter) ? filter : "all";
  const list = inFolder(reminders, current).slice().sort((a, b) => Number(a.done) - Number(b.done));
  const open = list.filter((reminder) => !reminder.done).length;

  function submit(event) {
    event.preventDefault();
    if (!text.trim()) {
      return;
    }
    actions.addReminder(text.trim(), current === "all" || current === "none" ? null : current);
    setText("");
  }

  return (
    <section className="widget widget--reminders" aria-labelledby="w-reminders">
      <header className="widget-head">
        <h2 id="w-reminders">{t("Promemoria")}</h2>
        <span className="widget-count num">{open}</span>
        <select className="calm-select widget-tool" value={current} onChange={(event) => setFilter(event.target.value)} aria-label={t("Cartella dei promemoria")}>
          <option value="all">{t("Tutte le cartelle")}</option>
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.name}
            </option>
          ))}
          <option value="none">{t("Senza cartella")}</option>
        </select>
      </header>

      <form className="task-form" onSubmit={submit}>
        <input
          className="calm-field"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("Da ricordare…")}
          aria-label={t("Nuovo promemoria")}
        />
        <button type="submit" className="calm-icon calm-icon--solid" disabled={!text.trim()} aria-label={t("Aggiungi promemoria")}>
          <IconPlus />
        </button>
      </form>

      {list.length === 0 ? (
        <p className="widget-empty">{t("Nessun promemoria qui.")}</p>
      ) : (
        <ul className="task-list">
          {list.slice(0, ROWS).map((reminder) => (
            <li key={reminder.id} className={`task task--compact ${reminder.done ? "task--done" : ""}`}>
              <input
                type="checkbox"
                className="calm-check"
                checked={reminder.done}
                onChange={() => actions.toggleReminder(reminder.id)}
                aria-label={reminder.text}
              />
              <p className="task-title">{reminder.text}</p>
              <select
                className="calm-select task-move"
                value={reminder.folderId || ""}
                onChange={(event) => actions.moveReminder(reminder.id, event.target.value || null)}
                aria-label={t("Cartella di {title}", { title: reminder.text })}
              >
                <option value="">{t("Senza cartella")}</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
              <button type="button" className="calm-icon" onClick={() => actions.deleteReminder(reminder.id)} aria-label={t("Elimina {title}", { title: reminder.text })}>
                <IconClose />
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.length > ROWS && <p className="widget-foot">{t("E altri {n}", { n: list.length - ROWS })}</p>}
    </section>
  );
}

export default RemindersCard;
