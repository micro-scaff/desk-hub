import {
  useState
} from "react";

import {
  Settings
} from "lucide-react";

import t from "@/i18";

import SidebarError from "./SidebarError";
import styles from "./Sidebar.module.css";

interface IProps {
  current: boolean;
  update: boolean;
  open: () => void;
}

/**
 * 显示侧栏设置入口和可用更新标记。
 * @param props 设置入口状态与操作。
 * @param props.current 当前是否位于设置页。
 * @param props.open 打开设置页的回调。
 * @param props.update 是否有可用更新。
 * @returns 侧栏底部的设置按钮。
 */
export default function SidebarFooter({
  current,
  open,
  update
}: IProps): React.JSX.Element {

  const [
    failed,
    setFailed
  ] = useState(false);

  return (
    <footer>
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

      {failed && (
        <SidebarError
          error={t("common:couldNotSaveSidebarSettingsPleaseTryAgain")}
          dismiss={() => {
            setFailed(false);
          }} />
      )}
    </footer>
  );
}
