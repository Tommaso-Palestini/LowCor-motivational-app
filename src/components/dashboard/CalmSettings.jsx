import { WIDGETS, SPANS, moveWidget, resolveWidgets, setWidget } from "../../logic/dashboard";
import {
  AlertsSection,
  AppearanceSection,
  BackupSection,
  EnergySection,
  PrivacySection,
  ShortcutsSection,
  Switch,
} from "../SettingsPanel";
import { LegalLink } from "../legal/Legal";
import { isDesktop } from "../../desktop";
import { IconArrowDown, IconArrowUp } from "../Icons";
import { t } from "../../i18n";

const THEMES = [
  { id: "nero", label: "Marmo nero" },
  { id: "bianco", label: "Marmo bianco" },
];

const NEONS = [
  { id: "ciano", label: "Ciano" },
  { id: "rosa", label: "Rosa" },
  { id: "lime", label: "Lime" },
  { id: "ambra", label: "Ambra" },
];

function Section({ title, description, children }) {
  return (
    <section className="set-row">
      <div className="set-label">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      <div className="set-panel settings">{children}</div>
    </section>
  );
}

function WidgetsList({ settings, set }) {
  const widgets = resolveWidgets(settings.widgets);
  const save = (next) => set("widgets", next);
  return (
    <>
      <ul className="set-widgets">
        {widgets.map((item, index) => {
          const label = t(WIDGETS.find((widget) => widget.id === item.id).label);
          return (
            <li key={item.id}>
              <span className="set-widget-name">{label}</span>
              <select
                className="calm-select"
                value={item.span}
                onChange={(event) => save(setWidget(widgets, item.id, { span: Number(event.target.value) }))}
                aria-label={t("Larghezza di {name}", { name: label })}
              >
                {SPANS.map((span) => (
                  <option key={span} value={span}>
                    {t("{n} colonne", { n: span })}
                  </option>
                ))}
              </select>
              <button type="button" className="calm-icon" disabled={index === 0} onClick={() => save(moveWidget(widgets, item.id, -1))} aria-label={t("Sposta {name} prima", { name: label })}>
                <IconArrowUp />
              </button>
              <button type="button" className="calm-icon" disabled={index === widgets.length - 1} onClick={() => save(moveWidget(widgets, item.id, 1))} aria-label={t("Sposta {name} dopo", { name: label })}>
                <IconArrowDown />
              </button>
              <Switch checked={!item.hidden} onChange={(value) => save(setWidget(widgets, item.id, { hidden: !value }))} label={t("Mostra {name}", { name: label })} />
            </li>
          );
        })}
      </ul>
      <button type="button" className="calm-text" onClick={() => set("widgets", null)}>
        {t("Torna alla disposizione di partenza")}
      </button>
    </>
  );
}

// Le impostazioni della dashboard minimal: una riga per area, etichetta a sinistra e pannello a destra
function CalmSettings({ year, settings, set, onExportBackup, onRestoreBackup, consent, onDeleteAll }) {
  return (
    <div className="dash set">
      <header className="dash-head">
        <div>
          <h1 className="dash-title">{t("Impostazioni")}</h1>
          <p className="dash-finding">{t("Tutto resta su questo computer. Le modifiche si salvano da sole.")}</p>
        </div>
      </header>

      <Section
        title={t("Modalità alto impatto")}
        description={t("L'interfaccia di prima, tutta intera: lava, onda di colori, aura, feed delle carte e annunci a schermo intero.")}
      >
        <div className="settings-row">
          <div>
            <p className="settings-name">{t("Modalità alto impatto")}</p>
            <p className="settings-hint">{t("Puoi tornare qui quando vuoi dalle sue impostazioni.")}</p>
          </div>
          <Switch checked={Boolean(settings.highImpact)} onChange={(value) => set("highImpact", value)} label={t("Modalità alto impatto")} />
        </div>
      </Section>

      <Section title={t("Marmo e neon")} description={t("Il fondo della dashboard e il colore che segna oggi, l'adesso e le cose fatte.")}>
        <div className="calm-segmented" role="group" aria-label={t("Marmo")}>
          {THEMES.map((theme) => (
            <button key={theme.id} type="button" aria-pressed={settings.theme === theme.id} onClick={() => set("theme", theme.id)}>
              {t(theme.label)}
            </button>
          ))}
        </div>
        <div className="neon-swatches" role="radiogroup" aria-label={t("Neon")}>
          {NEONS.map((neon) => (
            <button
              key={neon.id}
              type="button"
              role="radio"
              aria-checked={settings.neon === neon.id}
              className="neon-swatch"
              data-swatch={neon.id}
              onClick={() => set("neon", neon.id)}
            >
              <span aria-hidden="true" />
              {t(neon.label)}
            </button>
          ))}
        </div>
      </Section>

      <Section title={t("Aspetto")} description={t("Lingua, carattere, dimensione del testo, contrasto e movimenti.")}>
        <AppearanceSection settings={settings} set={set} />
      </Section>

      <Section
        title={t("Riquadri della dashboard")}
        description={t("Ordine, larghezza su 12 colonne e quali mostrare. Puoi farlo anche dalla dashboard con Personalizza.")}
      >
        <WidgetsList settings={settings} set={set} />
      </Section>

      <Section title={t("Calendario")} description={t("Quando una giornata va segnalata come troppo piena.")}>
        <EnergySection settings={settings} set={set} />
      </Section>

      <Section title={t("Promemoria e focus")} description={t("Avvisi dei blocchi e suono di fine sessione.")}>
        <AlertsSection settings={settings} set={set} />
        <div className="settings-row">
          <div>
            <p className="settings-name">{t("Suono di fine focus")}</p>
            <p className="settings-hint">{t("Due note morbide quando il timer arriva a zero.")}</p>
          </div>
          <Switch checked={settings.focusChime} onChange={(value) => set("focusChime", value)} label={t("Suono di fine focus")} />
        </div>
      </Section>

      <Section title={t("I tuoi dati")} description={t("Backup, privacy e aggiornamenti.")}>
        <BackupSection onExport={onExportBackup} onRestore={onRestoreBackup} />
        <PrivacySection consent={consent} onDeleteAll={onDeleteAll} />
        {isDesktop && (
          <div className="settings-row">
            <div>
              <p className="settings-name">{t("Cerca aggiornamenti")}</p>
              <p className="settings-hint">{t("All'avvio LowCor chiede a GitHub se c'è una versione nuova. Non manda nessun tuo dato.")}</p>
            </div>
            <Switch checked={settings.checkUpdates} onChange={(value) => set("checkUpdates", value)} label={t("Cerca aggiornamenti")} />
          </div>
        )}
      </Section>

      <Section title={t("Scorciatoie")}>
        <ShortcutsSection calm />
      </Section>

      <footer className="set-foot">
        <p>{t("© {year} LowCor · software libero, GPL 3", { year })}</p>
        <p>
          <LegalLink page="privacy" /> · <LegalLink page="terms" />
        </p>
      </footer>
    </div>
  );
}

export default CalmSettings;
