import {
  useState
} from "react";

import {
  Appearance,
  General,
  ToolSettings
} from "./components";
import type {
  ISettings
} from "./schema";
import styles from "./Settings.module.css";

export default function Preferences({
  prefs
}: { prefs: ISettings }): React.JSX.Element {
  const [
    error,
    setError
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  async function save(changes: Partial<ISettings>): Promise<void> {
    setBusy(true);
    setError("");

    try {
      await window.deskHub.saveSettings({
        ...prefs,
        ...changes
      });
    } catch (error) {
      setError(String(error).includes("快捷键") ? "快捷键已被占用，请尝试其他组合。" : "设置保存失败，请重试。");
    } finally {
      setBusy(false);
    }
  }

  function updateAppearance(value: Partial<ISettings["appearance"]>): Promise<void> {
    return save({
      appearance: {
        ...prefs.appearance,
        ...value
      }
    });
  }

  return (
    <div className={styles.root}>
      <h1>设置</h1>

      <Appearance
        appearance={prefs.appearance}
        busy={busy}
        onChange={updateAppearance}
        onError={setError} />

      <General
        shortcut={prefs.shortcut}
        closeToTray={prefs.closeToTray}
        busy={busy}
        onChange={save}
        onError={setError} />

      {error && (
        <p
          role="alert"
          className={styles.error}>
          {error}
        </p>
      )}

      <ToolSettings
        enabled={prefs.enabled}
        busy={busy}
        onChange={save} />
    </div>
  );
}
