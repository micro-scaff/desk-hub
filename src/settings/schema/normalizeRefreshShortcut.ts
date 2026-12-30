import normalizeShortcut from "./normalizeShortcut";
import shortcutKeys from "./shortcutKeys";

// 贴图、确认、取消、焦点切换和对象删除由截图编辑器处理。
const reserved = new Set([
  "F3",
  "Enter",
  "Escape",
  "Tab",
  "Delete",
  "Backspace",
  ...shortcutKeys.媒体
]);

/**
 * 刷新在浮层内匹配键盘事件，不能依赖主窗口的原生 Fn 检测。
 * @param input 待解析的刷新快捷键。
 * @param mac 是否按 macOS 规则识别修饰键。
 * @returns 浮层能匹配的组合，不支持时返回 undefined。
 */
export default function normalizeRefreshShortcut(input: unknown, mac: boolean): string | undefined {
  const shortcut = normalizeShortcut(input, mac);

  if (!shortcut || shortcut.startsWith("Fn+")) {
    return;
  }

  const parts = shortcut.split("+");

  const key = parts.pop() ?? "";

  if (reserved.has(key)) {
    return;
  }

  // 编辑器对 Ctrl / Command 组合的处理不区分其他修饰键。
  if ((parts.includes("Control") || parts.includes("Command") || parts.includes("Super")) && (/^[ACDPSZ]$/u).test(key)) {
    return;
  }

  // 方向键与空格用于精确取点，Shift 会加速光标。
  if ((/^(?:Up|Down|Left|Right|Space)$/u).test(key) && (shortcut === key || shortcut === `Shift+${key}`)) {
    return;
  }

  return shortcut;
}
