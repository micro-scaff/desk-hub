/**
 * 按平台格式化截图提示中使用的完整组合键。
 */
import shortcutLabel from "./shortcutLabel";

/**
 * 将存档键名转换为界面可读的按键序列。
 * @param shortcut 以加号分隔的快捷键。
 * @param mac 是否采用 macOS 按键符号。
 * @returns 组合键的显示文字。
 */
export default function formatShortcut(shortcut: string, mac: boolean): string {
  return shortcut.split("+").map(key => {
    return shortcutLabel(key, mac);
  }).join(" + ");
}
