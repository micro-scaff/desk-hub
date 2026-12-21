import keyCombination from "@/settings/schema/keyCombination";

/** 在浮层内按录制时的物理键和完整修饰键匹配，编辑标注时不接管输入。 */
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
