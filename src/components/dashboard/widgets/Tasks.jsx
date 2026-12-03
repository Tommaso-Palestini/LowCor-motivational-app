import { useState } from "react";
import { JOB_TITLE_MAX, groupJobs } from "../../../logic/jobs";
import { FOLDER_NAME_MAX, inFolder } from "../../../logic/folders";
import { addDays, parseDate } from "../../../logic/dates";
import { IconClose, IconFolder, IconPlus } from "../../Icons";
import { locale, t } from "../../../i18n";

const ROWS = 7;

function when(job, today) {
  if (!job.date) {
    return null;
  }
  if (job.date === today) {
    return t("oggi");
  }
  if (job.date === addDays(today, 1)) {
    return t("domani");
  }
  if (job.date === addDays(today, -1)) {
    return t("ieri");
  }
  return parseDate(job.date).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" });
}

function FolderTabs({ folders, jobs, filter, onFilter, actions }) {
  const [naming, setNaming] = useState(null);
  const open = jobs.filter((job) => !job.done);
  const tabs = [
    { id: "all", name: t("Tutte") },
    ...folders,
    { id: "none", name: t("Senza cartella") },
  ];
  const active = folders.find((folder) => folder.id === filter);

  function submit(event) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("name");
    if (naming === "new") {
      const id = actions.createFolder(String(value));
      if (id) {
        onFilter(id);
        setNaming(null);
      }
    } else {
      actions.renameFolder(naming, String(value));
      setNaming(null);
    }
  }

  return (
    <div className="folders">
      <div className="folder-tabs" role="tablist" aria-label={t("Cartelle")}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            className="folder-tab"
            onClick={() => onFilter(tab.id)}
            // Trascina una riga su una cartella per spostarla lì
            onDragOver={tab.id === "all" ? undefined : (event) => event.preventDefault()}
            onDrop={
              tab.id === "all"
                ? undefined
                : (event) => actions.moveJob(event.dataTransfer.getData("text/job"), tab.id === "none" ? null : tab.id)
            }
          >
            {tab.id !== "all" && tab.id !== "none" && <IconFolder />}
            {tab.name}
            <span className="folder-count num">{inFolder(open, tab.id).length}</span>
          </button>
        ))}
        <button type="button" className="folder-tab folder-tab--add" onClick={() => setNaming("new")}>
          <IconPlus />
          {t("Cartella")}
        </button>
      </div>

      {naming ? (
        <form className="folder-form" onSubmit={submit}>
          <input
            name="name"
            className="calm-field"
            defaultValue={naming === "new" ? "" : active?.name}
            maxLength={FOLDER_NAME_MAX}
            placeholder={t("Nome della cartella, es. Casa")}
            aria-label={t("Nome della cartella")}
            autoFocus
            onKeyDown={(event) => event.key === "Escape" && setNaming(null)}
          />
          <button type="submit" className="calm-button">
            {naming === "new" ? t("Crea") : t("Rinomina")}
          </button>
          <button type="button" className="calm-text" onClick={() => setNaming(null)}>
            {t("Annulla")}
          </button>
        </form>
      ) : (
        active && (
          <p className="folder-manage">
            <button type="button" className="calm-text" onClick={() => setNaming(active.id)}>
              {t("Rinomina {name}", { name: active.name })}
            </button>
            <button
              type="button"
              className="calm-text calm-text--danger"
              onClick={() => {
                actions.deleteFolder(active.id);
                onFilter("all");
              }}
            >
              {t("Elimina cartella")}
            </button>
          </p>
        )
      )}
    </div>
  );
}

function TaskRow({ job, today, folders, overdue, actions }) {
  const folder = folders.find((item) => item.id === job.folderId);
  const label = when(job, today);
  return (
    <li
      className={`task ${job.done ? "task--done" : ""}`}
      draggable={!job.done}
      onDragStart={(event) => event.dataTransfer.setData("text/job", job.id)}
    >
      <input
        type="checkbox"
        className="calm-check"
        checked={job.done}
        onChange={() => actions.toggleJob(job.id)}
        aria-label={job.title}
      />
      <div className="task-body">
        <p className="task-title">{job.title}</p>
        <p className="task-meta">
          {folder ? folder.name : t("Senza cartella")}
          {label && (
            <span className={overdue ? "task-late" : ""}>
              {overdue ? t("scaduta {when}", { when: label }) : label}
              {job.time ? `, ${job.time}` : ""}
            </span>
          )}
        </p>
      </div>
      {overdue && (
        <button type="button" className="calm-text" onClick={() => actions.postponeJob(job.id, addDays(today, 1))}>
          {t("A domani")}
        </button>
      )}
      <select
        className="calm-select task-move"
        value={job.folderId || ""}
        onChange={(event) => actions.moveJob(job.id, event.target.value || null)}
        aria-label={t("Cartella di {title}", { title: job.title })}
      >
        <option value="">{t("Senza cartella")}</option>
        {folders.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <button type="button" className="calm-icon" onClick={() => actions.deleteJob(job.id)} aria-label={t("Elimina {title}", { title: job.title })}>
        <IconClose />
      </button>
    </li>
  );
}

// Il riquadro principale: le cose da fare davanti a te, divise in cartelle
function Tasks({ jobs, folders, today, actions }) {
  const [filter, setFilter] = useState("all");
  const [showAll, setShowAll] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const folderFilter = filter === "all" || folders.some((folder) => folder.id === filter) || filter === "none" ? filter : "all";
  const groups = groupJobs(inFolder(jobs, folderFilter), today);
  const ordered = [
    ...groups.overdue.map((job) => ({ job, overdue: true })),
    ...[...groups.today, ...groups.upcoming, ...groups.someday, ...groups.done].map((job) => ({ job, overdue: false })),
  ];
  const visible = showAll ? ordered : ordered.slice(0, ROWS);
  const openCount = ordered.filter((row) => !row.job.done).length;

  function submit(event) {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }
    const folderId = folderFilter === "all" || folderFilter === "none" ? null : folderFilter;
    actions.addJob({ title, date, folderId });
    setTitle("");
    setDate("");
  }

  return (
    <section className="widget widget--tasks" aria-labelledby="w-tasks">
      <header className="widget-head">
        <h2 id="w-tasks">{t("Da fare")}</h2>
        <span className="widget-count num">{openCount}</span>
        {groups.done.length > 0 && (
          <button type="button" className="calm-text widget-tool" onClick={actions.clearDoneJobs}>
            {t("Togli le fatte")}
          </button>
        )}
      </header>

      <FolderTabs folders={folders} jobs={jobs} filter={folderFilter} onFilter={setFilter} actions={actions} />

      <form className="task-form" onSubmit={submit}>
        <input
          id="task-new"
          className="calm-field"
          value={title}
          maxLength={JOB_TITLE_MAX}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t("Cosa c'è da fare?")}
          aria-label={t("Nuova cosa da fare")}
        />
        <input
          type="date"
          className="calm-field task-date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          aria-label={t("Per quando (facoltativo)")}
        />
        <button type="submit" className="calm-button" disabled={!title.trim()}>
          <IconPlus />
          {t("Aggiungi")}
        </button>
      </form>

      {ordered.length === 0 ? (
        <p className="widget-empty">
          {folderFilter === "all" ? t("Niente da fare: scrivi qui sopra la prossima cosa.") : t("Questa cartella è vuota.")}
        </p>
      ) : (
        <ul className="task-list">
          {visible.map(({ job, overdue }) => (
            <TaskRow key={job.id} job={job} today={today} folders={folders} overdue={overdue} actions={actions} />
          ))}
        </ul>
      )}

      {ordered.length > ROWS && (
        <button type="button" className="calm-text widget-more" onClick={() => setShowAll((value) => !value)}>
          {showAll ? t("Mostra meno") : t("Mostra tutte ({n})", { n: ordered.length })}
        </button>
      )}
    </section>
  );
}

export default Tasks;
