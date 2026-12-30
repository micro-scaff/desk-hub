import type {
  BrowserWindow
} from "electron";

/**
 * 临时清除主窗画面，取消时同步恢复，防止迟到的清理覆盖下一轮透明度。
 * @param main 本轮需要避开的窗口。
 * @param signal 当前截图会话的取消信号。
 * @returns 可以提前恢复原透明度的函数。主窗已透明时由原会话负责恢复。
 */
export default function clearMain(main: BrowserWindow, signal: AbortSignal): (() => void) | undefined {
  const opacity = main.getOpacity();

  if (opacity === 0) {
    return;
  }

  let restored = false;

  function restore(): void {
    signal.removeEventListener("abort", restore);

    if (!restored && !main.isDestroyed()) {
      restored = true;
      main.setOpacity(opacity);
    }
  }

  main.setOpacity(0);
  signal.addEventListener("abort", restore, {
    once: true
  });

  return restore;
}
