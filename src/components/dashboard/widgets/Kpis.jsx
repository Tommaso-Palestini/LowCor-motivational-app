import { getBlocksForDate } from "../../../logic/blocks";
import { weekDates } from "../../../logic/dates";
import { groupJobs } from "../../../logic/jobs";
import { summarize } from "../../../logic/sports";
import { blockDuration, formatDuration } from "../../../logic/time";
import { plural, t } from "../../../i18n";

// Quattro numeri, una riga sola divisa da filetti: niente icone, niente tessere colorate
function Kpis({ data, today }) {
  const groups = groupJobs(data.jobs || [], today);
  const open = groups.today.length + groups.overdue.length;
  const todayBlocks = getBlocksForDate(data.blocks, today);
  const doneBlocks = todayBlocks.filter((block) => block.done).length;
  const week = new Set(weekDates(today));
  const weekMinutes = data.blocks
    .filter((block) => block.done && week.has(block.date))
    .reduce((sum, block) => sum + blockDuration(block), 0);
  const sport = summarize(data.workouts || [], [...week]);

  const cells = [
    {
      label: t("Da fare oggi"),
      value: open,
      note:
        groups.overdue.length > 0
          ? `${groups.overdue.length} ${plural(groups.overdue.length, "rimasta indietro", "rimaste indietro")}`
          : `${groups.done.length} ${plural(groups.done.length, "chiusa oggi", "chiuse oggi")}`,
    },
    {
      label: t("Blocchi chiusi oggi"),
      value: (
        <>
          {doneBlocks}
          <span className="kpi-unit"> / {todayBlocks.length}</span>
        </>
      ),
      note: todayBlocks.length === 0 ? t("Nessun blocco in agenda") : t("in agenda oggi"),
    },
    {
      label: t("Tempo fatto in settimana"),
      value: weekMinutes === 0 ? "0" : formatDuration(weekMinutes),
      note: t("blocchi e focus da lunedì"),
    },
    {
      label: t("Sport in settimana"),
      value: sport.minutes === 0 ? "0" : formatDuration(sport.minutes),
      note: `${sport.sessions} ${plural(sport.sessions, "sessione", "sessioni")} ${t("da lunedì")}`,
    },
  ];

  return (
    <section className="widget widget--kpis" aria-label={t("Numeri di oggi")}>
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
  );
}

export default Kpis;
