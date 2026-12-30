import t from "@/i18";

import type IShortcutProps from "./IShortcutProps";
import Keycaps from "./Keycaps";
import shortcutGroups from "./shortcutGroups";
import styles from "./Shortcuts.module.css";

/**
 * 在对应功能的示意下显示快捷键及工具可用性。
 * @param props 当前设置、快捷键状态和提示场景。
 * @returns 截图或工具搜索的快捷键说明。
 */
export default function ShortcutHint(props: IShortcutProps & { scope: "capture" | "search" }): React.JSX.Element {
  const groups = shortcutGroups(props, window.deskHub.mac);

  const {
    actions, status
  } = groups[props.scope];

  return (
    <div className={styles.hint}>
      {actions[0].name}
      <Keycaps keys={actions[0].keys} />

      {status && (
        <span className={styles.status}>
          {status}
        </span>
      )}

      {props.scope === "capture" && groups.disabledTools.length > 0 && (
        <span className={styles.disabled}>
          {t("guideKeys:toolDisabled", {
            tool: groups.disabledTools.join(t("guideKeys:separator"))
          })}
        </span>
      )}
    </div>
  );
}
