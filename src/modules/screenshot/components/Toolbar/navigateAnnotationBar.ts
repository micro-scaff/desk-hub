import type {
  KeyboardEvent
} from "react";

/** 左右键切换顶层工具，上下键进入并浏览分组。样式控件保留自己的方向键操作。 */
export default function navigateAnnotationBar(event: KeyboardEvent<HTMLDivElement>): void {
  const {
    target, currentTarget, key
  } = event;

  if (!(target instanceof HTMLButtonElement) || !currentTarget.contains(target) || event.defaultPrevented || event.nativeEvent.isComposing) {
    return;
  }

  const group = target.closest("[role=group]");

  const horizontal = key === "ArrowLeft" || key === "ArrowRight";

  const vertical = key === "ArrowUp" || key === "ArrowDown";

  if (horizontal && !group) {
    const buttons = [
      ...currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled")
    ].filter(item => {
      return !item.closest("[role=group]");
    });

    const step = key === "ArrowRight" ? 1 : -1;

    event.preventDefault();
    buttons[(buttons.indexOf(target) + step + buttons.length) % buttons.length]?.focus();
  } else if (vertical && !group && target.hasAttribute("aria-expanded")) {
    event.preventDefault();

    if (target.getAttribute("aria-expanded") === "false") {
      target.click();
    }

    requestAnimationFrame(() => {
      const fields = target.nextElementSibling?.querySelectorAll<HTMLElement>("button:enabled, input:not([hidden]):enabled, select:enabled");

      if (fields && target === document.activeElement) {
        fields[key === "ArrowDown" ? 0 : fields.length - 1]?.focus();
      }
    });
  } else if (vertical && group && !target.closest("[data-popup=true]")) {
    const items = [
      ...group.querySelectorAll<HTMLButtonElement>("button:enabled")
    ];

    const step = key === "ArrowDown" ? 1 : -1;

    event.preventDefault();
    items[(items.indexOf(target) + step + items.length) % items.length]?.focus();
  }
}
