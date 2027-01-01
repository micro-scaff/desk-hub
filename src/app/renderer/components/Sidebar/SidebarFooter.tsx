/**
 * 提供侧栏底部常驻的工具搜索和设置入口。
 */
import {
  Search,
  Settings
} from "lucide-react";

import t from "@/i18";

import type useSearchShortcut from "../../hooks/useSearchShortcut";
import styles from "./Sidebar.module.css";

interface IProps {
  shortcut: ReturnType<typeof useSearchShortcut>;
  expanded: boolean;
  searchCurrent: boolean;
  toggle: () => void;
  current: boolean;
  update: boolean;
  open: () => void;
}

/**
 * 显示当前搜索快捷键、未收藏工具的定位状态和设置更新提醒。
 * @param props 搜索与设置的入口状态及操作。
 * @returns 侧栏底部的搜索和设置按钮。
 */
export default function SidebarFooter(props: IProps): React.JSX.Element {
  const {
    shortcut, expanded, searchCurrent, toggle, current, open, update
  } = props;

  return (
    <footer>
      <button
        type="button"
        aria-label={t("common:searchTools")}
        data-tip={t("common:searchToolsShortcut", {
          value1: shortcut.label
        })}
        aria-haspopup="dialog"
        aria-expanded={expanded}
        aria-controls={expanded ? "tool-library" : undefined}
        aria-current={searchCurrent ? "location" : undefined}
        aria-keyshortcuts={shortcut.keys}
        onClick={toggle}>
        <Search
          size={21}
          strokeWidth={1.8}
          aria-hidden />

        <span className={styles.name}>
          {t("common:searchTools")}
        </span>
      </button>

      <span
        className={styles.divider}
        aria-hidden />

      <button
        type="button"
        aria-current={current ? "page" : undefined}
        aria-label={t("common:settings")}
        data-tip={t((update) ? "common:settingsUpdateAvailable" : "common:settings")}
        aria-description={update ? t("common:anUpdateIsAvailableOnTheAboutPage") : undefined}
        onClick={open}>
        <Settings
          size={21}
          strokeWidth={1.8}
          aria-hidden />

        <span className={styles.name}>
          {t("common:settings")}
        </span>

        {update && (
          <i
            className={styles.update}
            aria-hidden />
        )}
      </button>
    </footer>
  );
}
