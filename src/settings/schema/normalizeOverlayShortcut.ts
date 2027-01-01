/**
 * 统一校验刷新、取消和精确取点使用的窗口内按键。
 */
import normalizeShortcut from "./normalizeShortcut";
import shortcutKeys from "./shortcutKeys";

const reserved = new Set([
  "Tab",
  ...shortcutKeys.媒体
]);

/**
 * 保留 Tab 焦点导航，过滤浮层无法可靠接收的 Fn 组合和媒体键。
 * @param input 设置中的单键或组合键。
 * @param mac 是否使用 macOS 键名。
 * @returns 规范化的按键，不支持时返回 undefined。
 */
export default function normalizeOverlayShortcut(input: unknown, mac: boolean): string | undefined {
  const key = normalizeShortcut(input, mac);

  if (!key || key.startsWith("Fn+") || reserved.has(key.split("+").at(-1) ?? "")) {
    return;
  }

  return key;
}
