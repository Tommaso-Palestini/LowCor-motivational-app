import { useEffect, useRef, useState } from "react";
import { coinsFor, fillRatio, formatMoney, parseAmount, savedAmount } from "../../../logic/savings";
import { playClink } from "../../../logic/focusSound";
import { prefersReducedMotion } from "../../../logic/motion";
import { formatDate } from "../../../logic/dates";
import { IconPlus } from "../../Icons";
import { t } from "../../../i18n";

const QUICK = [500, 1000, 2000, 5000];
// Geometria del maialino (viewBox 0 -40 260 230): pancia ellittica, fessura in cima
const BODY = { cx: 118, cy: 108, rx: 82, ry: 60 };
const SLOT_X = 118;
const COIN_START = -24;
const PILE_EMPTY = BODY.cy + BODY.ry + 2;
const PILE_FULL = BODY.cy - BODY.ry + 8;

function pileTop(ratio) {
  const shown = ratio > 0 ? Math.max(ratio, 0.05) : 0;
  return PILE_EMPTY - shown * (PILE_EMPTY - PILE_FULL);
}

// La cima del mucchio: una fila di monete di taglio, un po' irregolare
const PILE_EDGE = (() => {
  let d = "M24 8";
  for (let x = 24, i = 0; x < 214; x += 12, i += 1) {
    d += ` q6 ${i % 3 === 1 ? -11 : -8} 12 ${i % 4 === 2 ? 1 : 0}`;
  }
  return `${d} V150 H24 Z`;
})();

// Una moneta che cade nella fessura, attraversa il vetro e rimbalza sul mucchio.
// Caduta con l'accelerazione di gravità (durata ∝ √altezza), giri che rallentano, poi si posa di piatto.
function Coin({ x, distance, delay, onDone }) {
  const fallRef = useRef(null);
  const spinRef = useRef(null);
  const done = useRef(onDone);

  useEffect(() => {
    const fall = Math.round(115 * Math.sqrt(distance / 10));
    const total = fall + 340;
    const land = fall / total;
    const bounce = land + (1 - land) * 0.35;
    const settle = land + (1 - land) * 0.7;
    const falling = fallRef.current.animate(
      [
        { transform: "translateY(0)", easing: "cubic-bezier(0.45, 0, 1, 1)" },
        { transform: `translateY(${distance}px)`, offset: land, easing: "cubic-bezier(0, 0, 0.35, 1)" },
        { transform: `translateY(${distance - 9}px)`, offset: bounce, easing: "cubic-bezier(0.65, 0, 1, 1)" },
        { transform: `translateY(${distance}px)`, offset: settle, opacity: 1 },
        { transform: `translateY(${distance + 3}px)`, opacity: 0 },
      ],
      { duration: total, delay, fill: "both" },
    );
    const turns = [];
    const steps = 7;
    for (let index = 0; index <= steps; index += 1) {
      turns.push({ transform: `scale(${index % 2 ? 0.14 : 1}, 1)`, offset: (land * index) / steps });
    }
    spinRef.current.animate(
      [...turns, { transform: "scale(1, 0.3)", offset: bounce }, { transform: "scale(1, 0.3)" }],
      { duration: total, delay, fill: "both" },
    );
    falling.finished.then(() => done.current(), () => {});
    return () => falling.cancel();
  }, [distance, delay]);

  return (
    <g transform={`translate(${x} ${COIN_START})`}>
      <g ref={fallRef}>
        <g ref={spinRef} className="piggy-coin">
          <circle r="10" fill="url(#piggy-coin-face)" />
          <circle r="10" className="piggy-coin-rim" />
          <circle r="7.4" className="piggy-coin-ring" />
          <text y="3.6" textAnchor="middle" className="piggy-coin-mark">
            €
          </text>
        </g>
      </g>
    </g>
  );
}

function Piggy({ ratio, full, drops, onDropDone, pigRef, riseDelay }) {
  const top = pileTop(ratio);
  return (
    <svg className={`piggy ${full ? "piggy--full" : ""}`} viewBox="0 -40 260 230" role="img" aria-label={t("Salvadanaio pieno al {n}%", { n: Math.round(ratio * 100) })}>
      <defs>
        <radialGradient id="piggy-glass" cx="0.36" cy="0.3" r="0.75">
          <stop offset="0" className="piggy-glass-hi" />
          <stop offset="0.55" className="piggy-glass-mid" />
          <stop offset="1" className="piggy-glass-rim" />
        </radialGradient>
        <radialGradient id="piggy-coin-face" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="0.45" stopColor="#e9b53c" />
          <stop offset="1" stopColor="#9c6a12" />
        </radialGradient>
        <linearGradient id="piggy-coin-edge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#a87417" />
        </linearGradient>
        <pattern id="piggy-coins" width="16" height="7" patternUnits="userSpaceOnUse">
          <ellipse cx="8" cy="3.5" rx="7.6" ry="3.2" fill="url(#piggy-coin-edge)" stroke="#8a5d0f" strokeWidth="0.6" />
          <ellipse cx="0" cy="7" rx="7.6" ry="3.2" fill="url(#piggy-coin-edge)" stroke="#8a5d0f" strokeWidth="0.6" />
          <ellipse cx="16" cy="7" rx="7.6" ry="3.2" fill="url(#piggy-coin-edge)" stroke="#8a5d0f" strokeWidth="0.6" />
        </pattern>
        <linearGradient id="piggy-depth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </linearGradient>
        <clipPath id="piggy-belly">
          <ellipse cx={BODY.cx} cy={BODY.cy} rx={BODY.rx - 2} ry={BODY.ry - 2} />
        </clipPath>
      </defs>

      <ellipse className="piggy-shadow" cx="122" cy="181" rx="84" ry="6" />

      <g ref={pigRef} className="piggy-pig">
        {/* Zampe e orecchio sul lato lontano, più in ombra */}
        <rect className="piggy-glass piggy-far" x="84" y="158" width="19" height="20" rx="7" />
        <rect className="piggy-glass piggy-far" x="168" y="144" width="19" height="34" rx="7" />
        <path className="piggy-glass piggy-far" d="M134 56c-1-17 8-27 17-27 3 11-2 21-9 29z" />

        <g clipPath="url(#piggy-belly)">
          <g className="piggy-pile" style={{ transform: `translateY(${top}px)`, transitionDelay: `${riseDelay}ms` }}>
            <path d={PILE_EDGE} fill="url(#piggy-coins)" />
            <path d={PILE_EDGE} fill="url(#piggy-depth)" />
          </g>
        </g>

        {drops.map((drop) => (
          <Coin key={drop.key} x={drop.x} distance={drop.distance} delay={drop.delay} onDone={() => onDropDone(drop.key)} />
        ))}

        <ellipse className="piggy-glass piggy-body" cx={BODY.cx} cy={BODY.cy} rx={BODY.rx} ry={BODY.ry} />
        <path className="piggy-glint" d="M62 70c10-12 26-19 42-20" />
        <path className="piggy-glint piggy-glint--soft" d="M48 100c0-6 2-12 5-17" />
        <ellipse className="piggy-glint-dot" cx="146" cy="66" rx="5" ry="2.4" transform="rotate(-24 146 66)" />

        <rect className="piggy-glass" x="58" y="150" width="19" height="28" rx="7" />
        <rect className="piggy-glass" x="146" y="155" width="19" height="23" rx="7" />
        <path className="piggy-glass" d="M150 60c-2-19 8-30 19-30 3 13-2 24-11 32z" />
        <path className="piggy-tail" d="M37 104c-9-1-13 7-8 11 5 3 10-4 4-7-6-2-11 2-14 7" />

        <ellipse className="piggy-glass" cx="199" cy="112" rx="13" ry="19" />
        <ellipse className="piggy-nostril" cx="196" cy="106" rx="2.2" ry="3.6" />
        <ellipse className="piggy-nostril" cx="203" cy="117" rx="2.2" ry="3.6" />
        <circle className="piggy-eye" cx="168" cy="86" r="3.4" />
        <circle className="piggy-eye-glint" cx="169.2" cy="84.8" r="1" />

        <rect className="piggy-slot" x={SLOT_X - 19} y="46" width="38" height="5" rx="2.5" />
      </g>
    </svg>
  );
}

function NewSaving({ onCreate, onCancel }) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  return (
    <form
      className="savings-new"
      onSubmit={(event) => {
        event.preventDefault();
        if (onCreate({ name, target })) {
          setName("");
          setTarget("");
        }
      }}
    >
      <input className="calm-field" value={name} onChange={(event) => setName(event.target.value)} placeholder={t("Per cosa risparmi?")} aria-label={t("Per cosa risparmi")} maxLength={40} />
      <input className="calm-field num" value={target} onChange={(event) => setTarget(event.target.value)} placeholder={t("Quanto, in €")} aria-label={t("Quanto vuoi mettere da parte, in euro")} inputMode="decimal" />
      <button type="submit" className="calm-button calm-button--primary">
        {t("Crea obiettivo")}
      </button>
      {onCancel && (
        <button type="button" className="calm-text" onClick={onCancel}>
          {t("Annulla")}
        </button>
      )}
    </form>
  );
}

// Il salvadanaio: un maialino di vetro che si riempie di monete man mano che versi
function PiggyBank({ savings, actions }) {
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [custom, setCustom] = useState("");
  const [drops, setDrops] = useState([]);
  const [riseDelay, setRiseDelay] = useState(0);
  const pigRef = useRef(null);
  const nextKey = useRef(0);

  const saving = savings.find((item) => item.id === selected) || savings[savings.length - 1] || null;
  const ratio = saving ? fillRatio(saving) : 0;
  const saved = saving ? savedAmount(saving) : 0;
  const last = saving?.deposits[saving.deposits.length - 1];

  function put(amount) {
    if (!saving) {
      return;
    }
    if (prefersReducedMotion()) {
      setRiseDelay(0);
      playClink();
    } else {
      const count = coinsFor(amount);
      const distance = pileTop(ratio) - COIN_START - 4;
      const landing = Math.round(115 * Math.sqrt(distance / 10));
      const added = Array.from({ length: count }, (_, index) => ({
        key: (nextKey.current += 1),
        x: SLOT_X + (index % 2 ? 4 : -4) * Math.min(index, 2),
        delay: index * 170,
        distance,
      }));
      setDrops((current) => [...current, ...added]);
      added.forEach((drop, index) => {
        const at = drop.delay + landing;
        playClink(at / 1000);
        // Il colpo delle monete fa ondeggiare il maialino sulle zampe, sempre meno
        pigRef.current?.animate(
          [
            { transform: "none" },
            { transform: "translateY(1.5px) scale(1.012, 0.985)", offset: 0.12 },
            { transform: `rotate(${index % 2 ? 1.6 : -2.2}deg)`, offset: 0.36 },
            { transform: `rotate(${index % 2 ? -0.9 : 1.3}deg)`, offset: 0.62 },
            { transform: "rotate(-0.3deg)", offset: 0.84 },
            { transform: "none" },
          ],
          { duration: 620, delay: at, easing: "ease-out" },
        );
      });
      setRiseDelay(added[added.length - 1].delay + landing);
    }
    actions.depositSaving(saving.id, amount);
  }

  return (
    <section className="widget widget--savings" aria-labelledby="w-savings">
      <header className="widget-head">
        <h2 id="w-savings">{t("Salvadanaio")}</h2>
        {savings.length > 1 && (
          <select
            className="calm-select"
            value={saving.id}
            onChange={(event) => {
              setRiseDelay(0);
              setSelected(event.target.value);
            }}
            aria-label={t("Obiettivo di risparmio")}
          >
            {savings.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        )}
        {saving && !creating && (
          <button type="button" className="calm-text widget-tool" onClick={() => setCreating(true)}>
            <IconPlus />
            {t("Obiettivo")}
          </button>
        )}
      </header>

      <div className="savings-body">
        <div className="savings-stage">
          <Piggy ratio={ratio} full={ratio >= 1} drops={drops} riseDelay={riseDelay} pigRef={pigRef} onDropDone={(key) => setDrops((current) => current.filter((drop) => drop.key !== key))} />
        </div>

        <div className="savings-side">
          {(creating || !saving) && (
            <>
              {!saving && <p className="widget-empty">{t("Dai un nome a quello per cui risparmi e una cifra: il maialino si riempie a ogni versamento.")}</p>}
              <NewSaving
                onCancel={saving ? () => setCreating(false) : null}
                onCreate={(draft) => {
                  const id = actions.createSaving(draft);
                  if (id) {
                    setRiseDelay(0);
                    setSelected(id);
                    setCreating(false);
                  }
                  return Boolean(id);
                }}
              />
            </>
          )}

          {saving && !creating && (
            <>
              <div>
                <p className="savings-amount num">{formatMoney(saved)}</p>
                <p className="savings-of">
                  {t("su {target} per {name}", { target: formatMoney(saving.target), name: saving.name })}
                </p>
              </div>
              <p className={`savings-status ${ratio >= 1 ? "savings-status--done" : ""}`}>
                {ratio >= 1
                  ? t("Obiettivo raggiunto.")
                  : t("{n}% fatto, mancano {left}.", { n: Math.floor(ratio * 100), left: formatMoney(saving.target - saved) })}
                {last && ` ${t("Ultimo versamento: {amount}, {date}.", { amount: formatMoney(last.amount), date: formatDate(last.date, { day: "numeric", month: "short" }) })}`}
              </p>

              <div className="savings-quick" role="group" aria-label={t("Versamento veloce")}>
                {QUICK.map((amount) => (
                  <button key={amount} type="button" className="calm-chip num" onClick={() => put(amount)} aria-label={t("Metti {amount} nel salvadanaio", { amount: formatMoney(amount) })}>
                    +{formatMoney(amount, { compact: true })}
                  </button>
                ))}
              </div>
              <form
                className="savings-custom"
                onSubmit={(event) => {
                  event.preventDefault();
                  const amount = parseAmount(custom);
                  if (amount) {
                    put(amount);
                    setCustom("");
                  }
                }}
              >
                <input className="calm-field num" value={custom} onChange={(event) => setCustom(event.target.value)} placeholder={t("Altro importo")} aria-label={t("Altro importo, in euro")} inputMode="decimal" />
                <button type="submit" className="calm-button" disabled={!parseAmount(custom)}>
                  {t("Metti nel salvadanaio")}
                </button>
              </form>
              <button type="button" className="calm-text savings-delete" onClick={() => actions.deleteSaving(saving.id)}>
                {t("Elimina obiettivo")}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default PiggyBank;
