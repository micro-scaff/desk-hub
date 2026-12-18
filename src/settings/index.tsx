import {
  useEffect,
  useState
} from "react";

import {
  ArrowLeft,
  CircleAlert,
  CircleCheck
} from "lucide-react";

import {
  Appearance,
  DataTransfer,
  General,
  ToolSettings
} from "./components";
import type {
  ISettings
} from "./schema";
import About from "./components/About/About";
import Capture from "./components/Capture/Capture";
import styles from "./Settings.module.css";

const captions = {
  idle: "更改自动保存",
  saving: "正在保存…",
  saved: "已保存"
};

interface IPreferencesProps {
  prefs: ISettings;
  onBack?: () => void;
}

export default function Preferences({
  prefs, onBack
}: IPreferencesProps): React.JSX.Element {
  const [
    error,
    setError
  ] = useState("");

  const [
    status,
    setStatus
  ] = useState<keyof typeof captions>("idle");

  const busy = status === "saving";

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

  async function save(changes: Partial<ISettings>): Promise<boolean> {
    if (busy) {
      return false;
    }

    setStatus("saving");
    setError("");

    try {
      await window.deskHub.saveSettings({
        ...prefs,
        ...changes
      });
      setStatus("saved");

      return true;
    } catch (error) {
      setStatus("idle");
      setError(String(error).includes("快捷键") ? "快捷键已被占用或系统不支持，请换一个组合。" : "设置保存失败，请重试。");

      return false;
    }
  }

  function updateAppearance(value: Partial<ISettings["appearance"]>): Promise<boolean> {
    return save({
      appearance: {
        ...prefs.appearance,
        ...value
      }
    });
  }

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <button
            type="button"
            className="btn"
            aria-label="返回"
            title={onBack ? "返回" : "请先启用工具"}
            disabled={!onBack}
            onClick={onBack}>
            <ArrowLeft aria-hidden />
          </button>

          <h1>设置</h1>
        </div>

        {error ? (
          <p
            role="alert"
            className={styles.error}>
            <CircleAlert
              size={16}
              aria-hidden />

            {error}
          </p>
        ) : (
          <p
            role="status"
            data-saved={status === "saved"}>
            {status === "saved" && (
              <CircleCheck
                size={16}
                aria-hidden />
            )}

            {captions[status]}
          </p>
        )}
      </header>

      <Appearance
        appearance={prefs.appearance}
        busy={busy}
        onChange={updateAppearance} />

      <General
        shortcut={prefs.shortcut}
        closeToTray={prefs.closeToTray}
        screenshot={prefs.enabled.screenshot}
        busy={busy}
        onChange={save} />

      <Capture />
      <DataTransfer busy={busy} />
      <About />

      <ToolSettings
        enabled={prefs.enabled}
        busy={busy}
        onChange={save} />
    </div>
  );
}
