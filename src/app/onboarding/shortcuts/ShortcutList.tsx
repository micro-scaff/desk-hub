import t from "@/i18";

import type IShortcutProps from "./IShortcutProps";
import Keycaps from "./Keycaps";
import shortcutGroups from "./shortcutGroups";
import styles from "./Shortcuts.module.css";

function Group({
  scope, status, actions
}: ReturnType<typeof shortcutGroups>["capture"]): React.JSX.Element {
  return (
    <section>
      <h3>
        {scope}

        {status && (
          <span className={styles.status}>
            {status}
          </span>
        )}
      </h3>

      <dl>
        {actions.map(({
          name, keys, alternative
        }) => {
          return (
            <div key={name}>
              <dt>
                {name}
              </dt>

              <dd>
                <Keycaps keys={keys} />

                {alternative && (
                  <>
                    {t("guideKeys:or")}
                    <Keycaps keys={alternative} />
                  </>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

/**
 * 按实际生效场景分组展示常用快捷键，每个操作对应一组或两组按键。
 * @param props 当前设置与快捷键状态。
 * @returns 主窗口、截图、标注、贴图和日程相关的快捷键速查表。
 */
export default function ShortcutList(props: IShortcutProps): React.JSX.Element {
  const groups = shortcutGroups(props, window.deskHub.mac);

  return (
    <div className={styles.list}>
      <div className={styles.workspace}>
        {groups.workspace.map(group => {
          return (
            <Group
              key={group.scope}
              {...group} />
          );
        })}
      </div>

      <div className={styles.editing}>
        {groups.editing.map(group => {
          return (
            <Group
              key={group.scope}
              {...group} />
          );
        })}
      </div>
    </div>
  );
}
