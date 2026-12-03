import { Suspense, lazy, useLayoutEffect } from "react";
import Dashboard from "./Dashboard";
import { CALM_VIEWS } from "../../logic/views";
import {
  IconCalendar,
  IconDumbbell,
  IconHome,
  IconLayers,
  IconPlus,
  IconSettings,
  IconTarget,
  IconGrid,
} from "../Icons";
import { t } from "../../i18n";
import "./Calm.css";

const SportView = lazy(() => import("./SportView"));
const CalmSettings = lazy(() => import("./CalmSettings"));

const ICONS = {
  dashboard: IconHome,
  calendar: IconCalendar,
  activities: IconLayers,
  sport: IconDumbbell,
  goals: IconGrid,
  settings: IconSettings,
};

// Il marchio: una lastra di marmo attraversata da una vena al neon
export function Mark() {
  return (
    <svg className="calm-mark" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="6" className="calm-mark-slab" />
      <path d="M3 17.5c4.5-1 5.5-6 9.5-7.5S19 9 21 4.5" className="calm-mark-vein" />
    </svg>
  );
}

function NavButtons({ view, onViewChange, views }) {
  return views.map((item) => {
    const Icon = ICONS[item.id];
    return (
      <button
        key={item.id}
        type="button"
        className="calm-nav-item"
        aria-current={view === item.id ? "page" : undefined}
        onClick={() => onViewChange(item.id)}
      >
        <Icon />
        <span>{t(item.label)}</span>
      </button>
    );
  });
}

// La dashboard minimal: barra laterale su marmo, una pagina per sezione.
function CalmShell({ view, onViewChange, data, now, today, actions, pages, hasFocus, onCapture, ...settingsProps }) {
  const { settings, onSettingsChange } = settingsProps;
  const set = (key, value) => onSettingsChange({ ...settings, [key]: value });

  // Il tema vive su <html>, così anche finestre e avvisi fuori dallo shell prendono marmo e neon
  useLayoutEffect(() => {
    const { dataset } = document.documentElement;
    dataset.shell = "calm";
    dataset.theme = settings.theme;
    dataset.neon = settings.neon;
    return () => {
      delete dataset.shell;
      delete dataset.theme;
      delete dataset.neon;
    };
  }, [settings.theme, settings.neon]);

  const mainViews = CALM_VIEWS.filter((item) => item.id !== "settings");
  const current = CALM_VIEWS.find((item) => item.id === view) || CALM_VIEWS[0];

  let page;
  if (view === "dashboard") {
    page = <Dashboard data={data} now={now} today={today} actions={actions} settings={settings} set={set} onViewChange={onViewChange} />;
  } else if (view === "sport") {
    page = <SportView workouts={data.workouts || []} today={today} actions={actions} />;
  } else if (view === "settings") {
    page = <CalmSettings year={now.getFullYear()} set={set} {...settingsProps} />;
  } else {
    page = <div className="calm-legacy">{pages[view]()}</div>;
  }

  return (
    <div className="calm">
      <aside className="calm-side">
        <p className="calm-brand">
          <Mark />
          LowCor
        </p>
        <nav className="calm-nav" aria-label={t("Sezioni")}>
          <NavButtons view={view} onViewChange={onViewChange} views={CALM_VIEWS} />
        </nav>
        <div className="calm-side-foot">
          <button type="button" className="calm-nav-item" onClick={onCapture} title={t("Butta lì un pensiero (Q)")}>
            <IconPlus />
            <span>{t("Butta lì un pensiero")}</span>
          </button>
          <button
            type="button"
            className={`calm-focus ${hasFocus ? "calm-focus--live" : ""}`}
            onClick={actions.openFocus}
            title={t("Focus (F)")}
          >
            <IconTarget />
            {hasFocus ? t("Focus attivo") : t("Focus")}
          </button>
        </div>
      </aside>

      <header className="calm-topbar">
        <p className="calm-brand">
          <Mark />
          <span>{t(current.label)}</span>
        </p>
        <button type="button" className="calm-icon" onClick={onCapture} aria-label={t("Butta lì un pensiero")}>
          <IconPlus />
        </button>
        <button
          type="button"
          className={`calm-icon ${hasFocus ? "calm-focus--live" : ""}`}
          onClick={actions.openFocus}
          aria-label={hasFocus ? t("Focus attivo") : t("Focus")}
        >
          <IconTarget />
        </button>
        <button
          type="button"
          className="calm-icon"
          aria-current={view === "settings" ? "page" : undefined}
          onClick={() => onViewChange("settings")}
          aria-label={t("Impostazioni")}
        >
          <IconSettings />
        </button>
      </header>

      <main className="calm-main">
        <div key={view} className="calm-page">
          <Suspense fallback={null}>{page}</Suspense>
        </div>
      </main>

      <nav className="calm-bottom" aria-label={t("Sezioni")}>
        <NavButtons view={view} onViewChange={onViewChange} views={mainViews} />
      </nav>
    </div>
  );
}

export default CalmShell;
