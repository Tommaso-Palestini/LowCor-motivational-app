import { useState } from "react";
import { SPANS, WIDGETS, moveWidget, resolveWidgets, setWidget } from "../../logic/dashboard";
import { getBlocksForDate } from "../../logic/blocks";
import { groupJobs } from "../../logic/jobs";
import { minutesOfDay, timeToMinutes } from "../../logic/time";
import { IconArrowDown, IconArrowUp, IconPlus, IconSliders, IconTarget } from "../Icons";
import Kpis from "./widgets/Kpis";
import Tasks from "./widgets/Tasks";
import Agenda from "./widgets/Agenda";
import SportCard from "./widgets/SportCard";
import RemindersCard from "./widgets/RemindersCard";
import GoalsCard from "./widgets/GoalsCard";
import InboxCard from "./widgets/InboxCard";
import Trend from "./widgets/Trend";
import PiggyBank from "./widgets/PiggyBank";
import WorkoutDialog from "./WorkoutDialog";
import { locale, plural, t } from "../../i18n";

function greeting(hour) {
  if (hour < 13) {
    return t("Buongiorno");
  }
  return hour < 18 ? t("Buon pomeriggio") : t("Buonasera");
}

// La riga sotto il saluto dice il fatto di oggi: quante cose aspettano e cosa viene dopo
function finding(data, today, now) {
  const groups = groupJobs(data.jobs || [], today);
  const parts = [];
  const due = groups.today.length;
  parts.push(due === 0 ? t("Niente in scadenza oggi") : `${due} ${plural(due, "cosa da fare oggi", "cose da fare oggi")}`);
  if (groups.overdue.length > 0) {
    parts.push(`${groups.overdue.length} ${plural(groups.overdue.length, "rimasta indietro", "rimaste indietro")}`);
  }
  const nowMinutes = minutesOfDay(now);
  const activities = new Map(data.activities.map((activity) => [activity.id, activity.name]));
  const next = getBlocksForDate(data.blocks, today).find((block) => !block.done && timeToMinutes(block.end) > nowMinutes);
  const sentence = parts.join(", ") + ".";
  if (!next) {
    return `${sentence} ${t("Agenda libera per il resto della giornata.")}`;
  }
  const name = activities.get(next.activityId) || t("Attività eliminata");
  return timeToMinutes(next.start) <= nowMinutes
    ? `${sentence} ${t("Adesso: {name}, fino alle {end}.", { name, end: next.end })}`
    : `${sentence} ${t("Prossimo blocco: {name} alle {start}.", { name, start: next.start })}`;
}

function WidgetControls({ item, index, count, onMove, onChange }) {
  const label = t(WIDGETS.find((widget) => widget.id === item.id).label);
  return (
    <div className="widget-edit" role="group" aria-label={t("Disposizione di {name}", { name: label })}>
      <button type="button" className="calm-icon" disabled={index === 0} onClick={() => onMove(-1)} aria-label={t("Sposta {name} prima", { name: label })}>
        <IconArrowUp />
      </button>
      <button type="button" className="calm-icon" disabled={index === count - 1} onClick={() => onMove(1)} aria-label={t("Sposta {name} dopo", { name: label })}>
        <IconArrowDown />
      </button>
      <select
        className="calm-select"
        value={item.span}
        onChange={(event) => onChange({ span: Number(event.target.value) })}
        aria-label={t("Larghezza di {name}", { name: label })}
      >
        {SPANS.map((span) => (
          <option key={span} value={span}>
            {t("{n} colonne", { n: span })}
          </option>
        ))}
      </select>
      <button type="button" className="calm-chip" aria-pressed={!item.hidden} onClick={() => onChange({ hidden: !item.hidden })}>
        {item.hidden ? t("Nascosto") : t("Visibile")}
      </button>
    </div>
  );
}

function Dashboard({ data, now, today, actions, settings, set, onViewChange }) {
  const [editing, setEditing] = useState(false);
  const [logging, setLogging] = useState(false);
  const widgets = resolveWidgets(settings.widgets);
  const shown = editing ? widgets : widgets.filter((item) => !item.hidden);
  const save = (next) => set("widgets", next);
  const name = settings.userName?.trim();
  const date = now.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });

  const render = {
    kpis: () => <Kpis data={data} today={today} />,
    tasks: () => <Tasks jobs={data.jobs || []} folders={data.folders || []} today={today} actions={actions} />,
    agenda: () => <Agenda data={data} now={now} today={today} actions={actions} onOpenCalendar={() => onViewChange("calendar")} />,
    sport: () => <SportCard workouts={data.workouts || []} today={today} onLog={() => setLogging(true)} onOpen={() => onViewChange("sport")} />,
    reminders: () => <RemindersCard reminders={data.reminders} folders={data.folders || []} actions={actions} />,
    goals: () => <GoalsCard activities={data.activities} blocks={data.blocks} now={now} onOpen={() => onViewChange("activities")} />,
    inbox: () => <InboxCard inbox={data.inbox || []} actions={actions} />,
    savings: () => <PiggyBank savings={data.savings || []} actions={actions} />,
    chart: () => <Trend data={data} today={today} />,
  };

  return (
    <div className="dash">
      <header className="dash-head">
        <div>
          <h1 className="dash-title">{name ? `${greeting(now.getHours())}, ${name}.` : `${greeting(now.getHours())}.`}</h1>
          <p className="dash-finding">
            <span className="dash-date">{date}</span> {finding(data, today, now)}
          </p>
        </div>
        <div className="dash-actions">
          <button type="button" className="calm-button" aria-pressed={editing} onClick={() => setEditing((value) => !value)}>
            <IconSliders />
            {editing ? t("Fatto") : t("Personalizza")}
          </button>
          <button type="button" className="calm-button" onClick={actions.openFocus}>
            <IconTarget />
            {t("Focus")}
          </button>
          <button
            type="button"
            className="calm-button calm-button--primary"
            onClick={() => document.getElementById("task-new")?.focus()}
          >
            <IconPlus />
            {t("Nuova cosa da fare")}
          </button>
        </div>
      </header>

      {editing && (
        <p className="dash-editing" role="status">
          {t("Sposta, allarga o nascondi i riquadri. Le scelte restano salvate; le trovi anche in Impostazioni.")}
        </p>
      )}

      <div className={`dash-grid ${editing ? "dash-grid--editing" : ""}`}>
        {shown.map((item, index) => (
          <div
            key={item.id}
            className={`dash-cell ${item.hidden ? "dash-cell--hidden" : ""}`}
            style={{ "--span": item.span }}
            data-widget={item.id}
            data-span={item.span}
          >
            {editing && (
              <WidgetControls
                item={item}
                index={index}
                count={shown.length}
                onMove={(step) => save(moveWidget(widgets, item.id, step))}
                onChange={(changes) => save(setWidget(widgets, item.id, changes))}
              />
            )}
            {render[item.id]()}
          </div>
        ))}
      </div>

      {logging && (
        <WorkoutDialog
          workouts={data.workouts || []}
          today={today}
          onSave={(draft) => actions.saveWorkout(draft) && setLogging(false)}
          onClose={() => setLogging(false)}
        />
      )}
    </div>
  );
}

export default Dashboard;
