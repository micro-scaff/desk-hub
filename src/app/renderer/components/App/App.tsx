import {
  lazy,
  Suspense,
  useEffect,
  useState
} from "react";

import {
  CircleAlert,
  X
} from "lucide-react";

import t from "@/i18";
import GuideDialog from "@/app/onboarding/renderer/GuideDialog";
import useHomePresentation from "@/app/onboarding/renderer/useHomePresentation";
import type {
  IUpdateInfo
} from "@/app/main/updater";
import type {
  ISettings
} from "@/settings/schema";

import useImportedVersions from "../../hooks/useImportedVersions";
import {
  renderTool
} from "../../../registry/tools";
import Sidebar from "../Sidebar/Sidebar";
import useMainShortcuts from "../../hooks/useMainShortcuts";
import {
  useToolNavigation
} from "../../hooks/useToolNavigation";
import styles from "./App.module.css";

const FolderSetting = lazy(() => {
  return import("@/modules/screen-recorder/components/FolderSetting");
});

const AudioPanel = lazy(() => {
  return import("@/modules/screen-recorder/components/AudioSettings");
});

const Preferences = lazy(() => {
  return import("@/settings");
});

/**
 * 装配主窗口导航、工具页面和首页展示。
 * @param props 主窗口参数。
 * @param props.prefs 当前应用设置。
 * @returns 主窗口内容。
 */
export default function App(props: { prefs: ISettings }): React.JSX.Element {
  const {
    prefs
  } = props;

  const {
    page, settings, backTarget, opened, visible, image, navigate, extract, expanded, setExpanded
  } = useToolNavigation(prefs.enabled);

  const [
    release,
    setRelease
  ] = useState<IUpdateInfo>();

  useEffect(() => {
    return window.deskHub.onUpdate(setRelease);
  }, []);

  const versions = useImportedVersions();

  const guide = useHomePresentation(page === visible.at(0));

  const shortcuts = useMainShortcuts(prefs);

  function replayGuide(): void {
    guide.request("replay");
  }

  function openGeneral(): void {
    navigate("settings", "general");
  }

  function openAudio(): void {
    navigate("settings", "audio");
  }

  const loading = (
    <div
      className={styles.loading}
      role="status">
      {t("common:loading")}
    </div>
  );

  const warning = guide.failed || (shortcuts.warning && page !== "settings");

  return (
    <div
      className={styles.frame}
      data-mac={window.deskHub.mac}>
      <Sidebar
        update={Boolean(release?.latest)}
        prefs={prefs}
        expanded={expanded}
        setExpanded={setExpanded}
        alternateSearch={shortcuts.alternateSearch}
        visible={visible}
        page={page}
        navigate={navigate} />

      <main
        className={styles.workspace}
        aria-label={t((page === "settings") ? "common:settings" : `tools:${page}`)}
        inert={expanded}>
        {visible.
            filter(id => {
              return opened.has(id);
            }).
            map(id => {
              return (
                <div
                  key={`${id}-${versions[id] ?? 0}`}
                  className={styles.page}
                  hidden={page !== id}>
                  <Suspense fallback={loading}>
                    {renderTool({
                      id,
                      active: page === id,
                      tasksEnabled: prefs.enabled.tasks,
                      shortcut: prefs.shortcut,
                      onSettings: id === "screen-recorder" ? openAudio : openGeneral,
                      onExtractText: prefs.enabled.ocr ? extract : undefined,
                      incoming: image
                    })}
                  </Suspense>
                </div>
              );
            })}

        {page === "settings" && (
          <Suspense fallback={loading}>
            <Preferences
              key={settings?.revision}
              initialSection={settings?.section}
              audioPanel={<AudioPanel />}
              folderSetting={<FolderSetting />}
              release={release}
              prefs={prefs}
              onReplayGuide={replayGuide}
              onBack={
                backTarget
                  ? () => {
                    navigate(backTarget);
                  }
                  : undefined
              } />
          </Suspense>
        )}
      </main>

      {guide.content && (
        <GuideDialog
          content={guide.content}
          prefs={prefs}
          available={shortcuts.available}
          alternateSearch={shortcuts.alternateSearch}
          onDismiss={guide.dismiss}
          onSettings={openGeneral} />
      )}

      {warning && !guide.content && (
        <div
          className={styles.warning}
          inert={expanded}
          role="alert">
          <CircleAlert size={17} />
          {t(guide.failed ? "onboarding:loadFailed" : "common:shortcutIsInUseOrUnsupportedChooseAnother")}

          <button
            onClick={() => {
              if (guide.failed) {
                guide.request(guide.failed);
              } else {
                openGeneral();
              }
            }}>
            {t(guide.failed ? "onboarding:retry" : "common:openSettings")}
          </button>

          <button
            aria-label={t("common:dismissNotice")}
            onClick={(guide.failed ? guide : shortcuts).dismiss}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
