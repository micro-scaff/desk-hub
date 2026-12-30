/**
 * 在窗口捕获阶段隔离工具热键，保留按钮激活、原生取消和系统窗口快捷键。
 * @param dialog 当前模态引导。
 * @param event 窗口收到的按键事件。
 * @returns {void} 无返回值。
 */
export default function guardGuideKeys(dialog: HTMLDialogElement, event: KeyboardEvent): void {
  event.stopImmediatePropagation();

  if (event.type !== "keydown" || event.isComposing) {
    return;
  }

  if (event.ctrlKey || event.metaKey || event.altKey) {
    if (![
      "KeyW",
      "KeyQ",
      "F4"
    ].includes(event.code)) {
      event.preventDefault();
    }

    return;
  }

  if (event.key === "Tab") {
    const buttons = dialog.querySelectorAll<HTMLButtonElement>("button:enabled");

    const [
      start
    ] = buttons;

    const end = buttons[buttons.length - 1];

    if (!dialog.contains(event.target as Node) || event.target === (event.shiftKey ? start : end)) {
      event.preventDefault();
      (event.shiftKey ? end : start)?.focus();
    }

    return;
  }

  if ([
    "Escape",
    "Enter",
    " "
  ].includes(event.key)) {
    return;
  }

  // 内容受窗口高度限制时，焦点留在操作区也能滚动阅读。
  event.preventDefault();

  const body = dialog.querySelector<HTMLElement>("article");

  if (body) {
    const offset: Record<string, number> = {
      ArrowUp: -40,
      ArrowDown: 40,
      PageUp: -body.clientHeight,
      PageDown: body.clientHeight,
      Home: -body.scrollHeight,
      End: body.scrollHeight
    };

    if (Object.hasOwn(offset, event.key)) {
      body.scrollBy(0, offset[event.key]);
    }
  }
}
