import type {
  KeyboardEvent
} from "react";

/**
 * 方向键浏览收藏，按 Enter 或空格打开，避免路过工具时触发加载。
 * @param event 收藏工具按钮收到的键盘事件。
 * @returns {void} 无返回值。
 */
export default function moveFavoriteFocus(event: KeyboardEvent<HTMLElement>): void {
  if (!(event.target instanceof HTMLButtonElement) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) {
    return;
  }

  const buttons = [
    ...event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-tool]")
  ];

  const index = buttons.indexOf(event.target);

  if (index === -1) {
    return;
  }

  const targets: Record<string, number> = {
    ArrowUp: (index + buttons.length - 1) % buttons.length,
    ArrowDown: (index + 1) % buttons.length,
    Home: 0,
    End: buttons.length - 1
  };

  const next = buttons[targets[event.key]];

  if (next) {
    event.preventDefault();
    next.focus();
  }
}
