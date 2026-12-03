import { useLayoutEffect, useRef, useState } from "react";
import { niceTicks } from "../../../logic/dashboard";
import { t } from "../../../i18n";

const PAD = { top: 16, right: 8, bottom: 28, left: 44 };

// Colonne a una sola serie: la colonna "di adesso" al neon, le altre in tono di marmo,
// una linea tratteggiata per la media. Larghezza presa dal contenitore, testo mai deformato.
function BarChart({ rows, format, integer = false, minutes = false, height = 200, caption, average = true }) {
  const boxRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    // Prima misura subito, senza aspettare il primo avviso dell'observer (WebKit a volte tarda)
    setWidth(Math.round(box.clientWidth));
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const max = Math.max(...rows.map((row) => row.value), 0);
  const ticks = niceTicks(max, { integer, minutes });
  const top = ticks[ticks.length - 1];
  const plotWidth = Math.max(width - PAD.left - PAD.right, 0);
  const plotHeight = height - PAD.top - PAD.bottom;
  const slot = rows.length ? plotWidth / rows.length : 0;
  const barWidth = Math.min(slot * 0.62, 40);
  const y = (value) => PAD.top + plotHeight - (value / top) * plotHeight;
  const mean = rows.length ? rows.reduce((sum, row) => sum + row.value, 0) / rows.length : 0;
  // Etichette dell'asse x: al massimo 7, a passo fisso che finisce sull'ultima colonna
  const every = Math.max(1, Math.ceil(rows.length / 7));

  return (
    <figure className="bar-chart">
      <div ref={boxRef} className="bar-chart-box" onPointerLeave={() => setHover(null)}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={caption}>
            {ticks.map((tick) => (
              <g key={tick}>
                <line className={tick === 0 ? "chart-base" : "chart-grid"} x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} />
                <text className="chart-tick" x={PAD.left - 8} y={y(tick)} dy="0.32em" textAnchor="end">
                  {format(tick, true)}
                </text>
              </g>
            ))}
            {rows.map((row, index) => {
              const x = PAD.left + slot * index + (slot - barWidth) / 2;
              const h = Math.max(y(0) - y(row.value), 0);
              const r = Math.min(4, h / 2, barWidth / 2);
              const base = y(0);
              return (
                <g key={row.key} onPointerEnter={() => setHover(index)}>
                  <rect className="chart-hit" x={PAD.left + slot * index} y={PAD.top} width={slot} height={plotHeight} />
                  {h > 0 && (
                    <path
                      className={`chart-bar ${row.current ? "chart-bar--now" : ""} ${hover === index ? "chart-bar--hover" : ""}`}
                      d={`M${x},${base}V${base - h + r}q0,-${r} ${r},-${r}H${x + barWidth - r}q${r},0 ${r},${r}V${base}Z`}
                    />
                  )}
                  {(rows.length - 1 - index) % every === 0 && (
                    <text className={`chart-tick ${row.current ? "chart-tick--now" : ""}`} x={x + barWidth / 2} y={height - 8} textAnchor="middle">
                      {row.label}
                    </text>
                  )}
                </g>
              );
            })}
            {average && mean > 0 && <line className="chart-ref" x1={PAD.left} x2={width - PAD.right} y1={y(mean)} y2={y(mean)} />}
          </svg>
        )}
        {hover !== null && rows[hover] && (
          <p
            className="chart-tooltip"
            style={{ left: PAD.left + slot * hover + slot / 2, top: Math.max(y(rows[hover].value) - 8, 0) }}
          >
            {rows[hover].title}: <strong>{format(rows[hover].value)}</strong>
          </p>
        )}
      </div>
      {average && mean > 0 && <figcaption className="chart-key">{t("media {value}", { value: format(Math.round(mean)) })}</figcaption>}
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.title}</th>
              <td>{format(row.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export default BarChart;
