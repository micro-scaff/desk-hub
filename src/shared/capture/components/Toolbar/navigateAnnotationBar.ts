import type {
  KeyboardEvent
} from "react";

/**
 * 左右键在平铺的可用工具间循环，弹窗和属性控件保留自己的按键行为。
 * @param event 标注工具栏收到的键盘事件。
 * @returns {void} 无返回值。
 */
export default function navigateAnnotationBar(event: KeyboardEvent<HTMLDivElement>): void {
  const {
    target, currentTarget, key
  } = event;

  if (!(target instanceof HTMLButtonElement) || !currentTarget.contains(target) || event.defaultPrevented || event.nativeEvent.isComposing) {
    return;
  }

  if (key !== "ArrowLeft" && key !== "ArrowRight") {
    return;
  }

  const buttons = [
    ...currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled")
  ];

  const step = key === "ArrowRight" ? 1 : -1;

  event.preventDefault();
  buttons[(buttons.indexOf(target) + step + buttons.length) % buttons.length]?.focus();
}
