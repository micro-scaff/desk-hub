import styles from "./Shortcuts.module.css";

/**
 * 逐键显示快捷键组合，不绑定键盘事件。
 * @param props 键帽参数。
 * @param props.keys 当前系统下的按键名称。
 * @returns 一组只读键帽。
 */
export default function Keycaps({
  keys
}: { keys: string[] }): React.JSX.Element {
  return (
    <span className={styles.keys}>
      {keys.map(key => {
        return (
          <kbd key={key}>
            {key}
          </kbd>
        );
      })}
    </span>
  );
}
