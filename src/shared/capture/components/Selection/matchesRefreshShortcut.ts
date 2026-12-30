import keyCombination from "@/settings/schema/keyCombination";

/**
 * 在浮层内按录制时的物理键和完整修饰键匹配，编辑标注时不接管输入。
 * @param event 浮层收到的按键事件。
 * @param shortcut 设置中保存的刷新组合键。
 * @param mac 是否按 macOS 规则匹配修饰键。
 * @returns 本次按键是否应触发刷新。
 */
export default function matchesRefreshShortcut(event: KeyboardEvent, shortcut: string, mac: boolean): boolean {
  if (event.defaultPrevented || event.repeat || event.isComposing) {
    return false;
  }

  const {
    target
  } = event;

  if (target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select, [data-select], [data-color-field]"))) {
    return false;
  }

  return keyCombination(event, mac, false) === shortcut;
}
