/**
 * 显示引导中快速截图步骤的快捷键状态。
 */
import t from "@/i18";

import type IShortcutProps from "./IShortcutProps";
import Keycaps from "./Keycaps";
import shortcutGroups from "./shortcutGroups";
import styles from "./Shortcuts.module.css";

/**
 * 在快速截图示意下显示快捷键及工具可用性。
 * @param props 当前设置和快捷键状态。
 * @returns 截图快捷键说明。
 */
export default function ShortcutHint(props: IShortcutProps): React.JSX.Element {
  const groups = shortcutGroups(props, window.deskHub.mac);

  const {
    actions, status
  } = groups.capture;

  return (
    <div className={styles.hint}>
      {actions[0].name}
      <Keycaps keys={actions[0].keys} />

      <span className={status ? styles.status : styles.paused}>
        {status ?? t("onboarding:capturePaused")}
      </span>

      {groups.disabledTools.length > 0 && (
        <span className={styles.disabled}>
          {t("guideKeys:toolDisabled", {
            tool: groups.disabledTools.join(t("guideKeys:separator"))
          })}
        </span>
      )}
    </div>
  );
}
