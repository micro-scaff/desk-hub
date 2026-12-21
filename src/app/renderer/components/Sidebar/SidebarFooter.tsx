import {
  useState
} from "react";

import {
  PanelLeftClose,
  PanelLeftOpen,
  Settings
} from "lucide-react";

import type {
  ISettings
} from "@/settings/schema";

import SidebarError from "./SidebarError";
import styles from "./Sidebar.module.css";

interface IProps {
  prefs: ISettings;
  current: boolean;
  update: boolean;
  open: () => void;
}

export default function SidebarFooter({
  prefs, current, open, update
}: IProps): React.JSX.Element {
  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    failed,
    setFailed
  ] = useState(false);

  const labels = prefs.appearance.sidebarMode === "labels";

  const Toggle = labels ? PanelLeftClose : PanelLeftOpen;

  const label = labels ? "收起侧边栏" : "展开侧边栏";

  async function toggle(): Promise<void> {
    setBusy(true);
    setFailed(false);

    try {
      await window.deskHub.saveSettings({
        appearance: {
          sidebarMode: labels ? "icons" : "labels"
        }
      });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <footer>
      <button
        type="button"
        aria-label={label}
        data-tip={label}
        aria-expanded={labels}
        aria-disabled={busy}
        onClick={() => {
          if (!busy) {
            void toggle();
          }
        }}>
        <Toggle
          size={20}
          strokeWidth={1.8}
          aria-hidden />

        <span className={styles.name}>
          {label}
        </span>
      </button>

      <button
        type="button"
        aria-current={current ? "page" : undefined}
        aria-label="设置"
        data-tip={update ? "设置 · 有可用更新" : "设置"}
        aria-description={update ? "关于页面有可用更新" : undefined}
        onClick={open}>
        <Settings
          size={21}
          strokeWidth={1.8}
          aria-hidden />

        <span className={styles.name}>设置</span>

        {update && (
          <i
            className={styles.update}
            aria-hidden />
        )}
      </button>

      {failed && (
        <SidebarError
          error="未能保存侧边栏设置，请重试。"
          dismiss={() => {
            setFailed(false);
          }} />
      )}
    </footer>
  );
}
