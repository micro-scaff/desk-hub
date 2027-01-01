/**
 * 在使用引导中展示截图和取点快捷键。
 */
import type IShortcutProps from "./IShortcutProps";
import Keycaps from "./Keycaps";
import shortcutGroups from "./shortcutGroups";
import styles from "./Shortcuts.module.css";

/**
 * 按操作名称列出同一场景的按键。
 * @param props 快捷键分组。
 * @param props.scope 快捷键生效场景。
 * @param props.status 当前不可用的原因。
 * @param props.actions 当前分组的可配置操作。
 * @returns 场景标题和快捷键列表。
 */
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
          name, keys
        }) => {
          return (
            <div key={name}>
              <dt>
                {name}
              </dt>

              <dd>
                <Keycaps keys={keys} />
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

/**
 * 按实际生效场景展示可配置的截图快捷键。
 * @param props 当前设置与快捷键状态。
 * @returns 截图及精确取点的快捷键速查表。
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

      <div className={styles.precision}>
        <Group {...groups.precision} />
      </div>
    </div>
  );
}
