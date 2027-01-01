/**
 * 组织设置分区，处理保存反馈并保护未提交的工具草稿。
 */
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
import toolDrafts from "@/shared/utils/toolDrafts";

import {
  Appearance,
  DataTransfer,
  General,
  ToolSettings
} from "./components";
import type {
  TSettingsPatch
} from "./schema";
import type IPreferencesProps from "./IPreferencesProps";
import About from "./components/About/About";
import Capture from "./components/Capture/Capture";
import SaveStatus from "./SaveStatus";
import SettingsNav from "./SettingsNav";
import styles from "./SettingsLayout.module.css";

/**
 * 组合设置分区和应用层提供的导航操作。
 * @param props 当前设置、初始分区、更新信息及导航与引导回调。
 * @returns 设置页面。
 */
export default function Preferences(props: IPreferencesProps): React.JSX.Element {
  const {
    prefs, onBack, onReplayGuide, initialSection, release
  } = props;

  const [
    section,
    setSection
  ] = useState<ComponentProps<typeof SettingsNav>["section"]>(initialSection ?? (onBack ? "appearance" : "tools"));

  const [
    error,
    setError
  ] = useState("");

  const [
    status,
    setStatus
  ] = useState<ComponentProps<typeof SaveStatus>["status"]>("idle");

  const busy = status === "saving";

  const showStatus = section !== "audio" && (status !== "idle" || (section !== "data" && section !== "about"));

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

  /**
   * 在提交启停变更前检查草稿，保存过程中避免重复提交。
   * @param changes 本次调整的设置项。
   * @returns 是否成功保存。
   */
  async function save(changes: TSettingsPatch): Promise<boolean> {
    if (busy) {
      return false;
    }

    const draft = changes.enabled && toolDrafts.disabledBy(changes.enabled);

    if (draft) {
      setError(t("common:draftBeforeDisabling", {
        tool: t(`tools:${draft}`)
      }));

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
              onChange={appearance => {
                return save({
                  appearance
                });
              }} />
          )}

          {section === "general" && (
            <General
              folderSetting={props.folderSetting}
              shortcut={prefs.shortcut}
              refreshShortcut={prefs.refreshShortcut}
              closeToTray={prefs.closeToTray}
              screenshot={prefs.enabled.screenshot}
              busy={busy}
              onChange={save} />
          )}

          {section === "capture" && <Capture />}
          {section === "audio" && props.audioPanel}
          {section === "data" && <DataTransfer busy={busy} />}

          {section === "about" && (
            <About
              release={release}
              onReplayGuide={onReplayGuide}
              autoCheck={prefs.autoCheckUpdates}
              busy={busy}
              save={save} />
          )}

          {section === "tools" && (
            <ToolSettings
              tools={props.tools}
              enabled={prefs.enabled}
              busy={busy}
              onChange={save} />
          )}
        </div>
      </div>
    </div>
  );
}
