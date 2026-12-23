import {
  useEffect,
  useState
} from "react";
import type {
  ComponentProps
} from "react";

import {
  ArrowLeft
} from "lucide-react";

import t from "@/i18";

import {
  Appearance,
  DataTransfer,
  General,
  ToolSettings
} from "./components";
import type {
  ISettings,
  TSettingsPatch
} from "./schema";
import About from "./components/About/About";
import Capture from "./components/Capture/Capture";
import SaveStatus from "./SaveStatus";
import SettingsNav from "./SettingsNav";
import styles from "./SettingsLayout.module.css";

type TSection = ComponentProps<typeof SettingsNav>["section"];

interface IPreferencesProps {
  prefs: ISettings;
  onBack?: () => void;
  release?: ComponentProps<typeof About>["release"];
  initialSection?: "general" | "tools";
}

export default function Preferences({
  prefs, onBack, initialSection, release
}: IPreferencesProps): React.JSX.Element {
  const [
    section,
    setSection
  ] = useState<TSection>(onBack ? initialSection ?? "appearance" : "tools");

  const [
    error,
    setError
  ] = useState("");

  const [
    status,
    setStatus
  ] = useState<ComponentProps<typeof SaveStatus>["status"]>("idle");

  const busy = status === "saving";

  const showStatus = status !== "idle" || (section !== "data" && section !== "about");

  useEffect(() => {
    if (status !== "saved") {
      return;
    }

    const timer = window.setTimeout(() => {
      setStatus("idle");
    }, 2500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    status
  ]);

  async function save(changes: TSettingsPatch): Promise<boolean> {
    if (busy) {
      return false;
    }

    setStatus("saving");
    setError("");

    try {
      await window.deskHub.saveSettings(changes);
      setStatus("saved");

      return true;
    } catch (error) {
      setStatus("idle");
      setError(t((String(error).includes("快捷键")) ? "common:shortcutIsInUseOrUnsupportedChooseAnother" : "common:couldNotSaveSettingsTryAgain"));

      return false;
    }
  }

  function updateAppearance(value: Partial<ISettings["appearance"]>): Promise<boolean> {
    return save({
      appearance: value
    });
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <button
            type="button"
            className="btn"
            aria-label={t("common:back")}
            title={t((onBack) ? "common:back" : "common:enableAToolFirst")}
            disabled={!onBack}
            onClick={onBack}>
            <ArrowLeft aria-hidden />
          </button>

          <h1>
            {t("common:settings")}
          </h1>
        </div>

        <SaveStatus
          error={error}
          status={status}
          visible={showStatus} />
      </header>

      <div className={styles.body}>
        <SettingsNav
          update={Boolean(release?.latest)}
          section={section}
          setSection={setSection} />

        <div
          className={styles.content}
          id="settings-panel"
          role="tabpanel"
          aria-labelledby={`settings-tab-${section}`}
          tabIndex={0}>
          {section === "appearance" && (
            <Appearance
              appearance={prefs.appearance}
              busy={busy}
              onChange={updateAppearance} />
          )}

          {section === "general" && (
            <General
              shortcut={prefs.shortcut}
              refreshShortcut={prefs.refreshShortcut}
              closeToTray={prefs.closeToTray}
              screenshot={prefs.enabled.screenshot}
              busy={busy}
              onChange={save} />
          )}

          {section === "capture" && <Capture />}
          {section === "data" && <DataTransfer busy={busy} />}

          {section === "about" && (
            <About
              release={release}
              autoCheck={prefs.autoCheckUpdates}
              busy={busy}
              save={save} />
          )}

          {section === "tools" && (
            <ToolSettings
              enabled={prefs.enabled}
              busy={busy}
              onChange={save} />
          )}
        </div>
      </div>
    </div>
  );
}
