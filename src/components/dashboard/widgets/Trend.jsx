import { useState } from "react";
import { METRICS, dailySeries, formatMinutes } from "../../../logic/dashboard";
import { formatDate } from "../../../logic/dates";
import BarChart from "./BarChart";
import { t } from "../../../i18n";

const DAYS = 14;

// Il grafico in fondo alla dashboard: quanto hai fatto negli ultimi 14 giorni, oggi al neon
function Trend({ data, today }) {
  const [metric, setMetric] = useState("time");
  const series = dailySeries(data, metric, today, DAYS);
  const isCount = metric === "tasks";
  const total = series.reduce((sum, day) => sum + day.value, 0);
  const rows = series.map((day) => ({
    key: day.date,
    value: day.value,
    current: day.date === today,
    label: day.date === today ? t("oggi") : formatDate(day.date, { day: "numeric" }),
    title: formatDate(day.date, { weekday: "short", day: "numeric", month: "short" }),
  }));
  const format = isCount ? (value) => String(value) : formatMinutes;
  const label = t(METRICS.find((item) => item.id === metric).label);

  return (
    <section className="widget widget--chart" aria-labelledby="w-chart">
      <header className="widget-head">
        <h2 id="w-chart">{t("Andamento")}</h2>
        <p className="widget-sub num">
          {t("ultimi {n} giorni", { n: DAYS })}: {isCount ? total : formatMinutes(total)}
        </p>
        <div className="calm-segmented widget-tool" role="group" aria-label={t("Cosa mostra il grafico")}>
          {METRICS.map((item) => (
            <button key={item.id} type="button" aria-pressed={metric === item.id} onClick={() => setMetric(item.id)}>
              {t(item.label)}
            </button>
          ))}
        </div>
      </header>
      <BarChart
        rows={rows}
        format={format}
        integer
        minutes={!isCount}
        height={220}
        caption={t("{metric} per giorno, ultimi {n} giorni", { metric: label, n: DAYS })}
      />
    </section>
  );
}

export default Trend;
