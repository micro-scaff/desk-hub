/** 协调多个临时隐藏请求和窗口恢复时机。 */
import type {
  BrowserWindow
} from "electron";

interface IVisibility {
  pause: (signal: AbortSignal) => boolean;
  show: () => void;
}

/**
 * 协调截图、锁屏与休眠，只在最后一次暂停结束后显示已就绪的窗口。
 * @param readyWindow 获取当前已完成布局的桌宠窗口。
 * @returns 临时隐藏和无焦点显示的方法。
 */
export default function createDesktopVisibility(readyWindow: () => BrowserWindow | undefined): IVisibility {
  const pauses = new Set<AbortSignal>();

  const opacity = new WeakMap<BrowserWindow, number>();

  function show(): void {
    const win = readyWindow();

    if (!win || win.isDestroyed() || pauses.size > 0) {
      return;
    }

    const previous = opacity.get(win);

    if (previous !== undefined) {
      win.setOpacity(previous);
      opacity.delete(win);
    }

    win.showInactive();
  }

  function pause(signal: AbortSignal): boolean {
    if (signal.aborted || pauses.has(signal)) {
      return false;
    }

    // 即便还没有窗口，也要拦住暂停期间刚加载完成或重建的窗口。
    pauses.add(signal);
    signal.addEventListener("abort", () => {
      pauses.delete(signal);
      show();
    }, {
      once: true
    });
    const win = readyWindow();

    if (!win || win.isDestroyed() || !win.isVisible()) {
      return false;
    }

    // macOS 面板会淡出，先清空可见内容，避免取屏首帧留下半透明宠物。
    if (process.platform === "darwin" && !opacity.has(win)) {
      opacity.set(win, win.getOpacity());
      win.setOpacity(0);
    }

    win.hide();

    return true;
  }

  return {
    pause,
    show
  };
}
