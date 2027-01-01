/**
 * 在截图选区、倒计时和刷新入口复用完整组合键匹配。
 */
import keyCombination from "@/settings/schema/keyCombination";

/**
 * 在浮层内按录制时的物理键和完整修饰键匹配，编辑标注时不接管输入。
 * @param event 浮层收到的按键事件。
 * @param shortcut 设置中保存的按键组合。
 * @param mac 是否按 macOS 规则匹配修饰键。
 * @param repeat 是否允许长按连续移动，默认禁止重复触发。
 * @returns 本次按键是否应触发对应操作。
 */
export default function matchesSelectionKey(event: KeyboardEvent, shortcut: string, mac: boolean, repeat = false): boolean {
  if (event.defaultPrevented || (!repeat && event.repeat) || event.isComposing) {
    return false;
  }

  const {
    target
  } = event;

  if (target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select, [data-select], [data-color-field]"))) {
    return false;
  }

  if (target instanceof HTMLElement && target.matches("button") && (event.key === "Enter" || event.code === "Space")) {
    return false;
  }

  return keyCombination(event, mac, false) === shortcut;
}
