/** 复用一个透明宠物层，跟随主窗口切换显示器并在截图时让出画面。 */
import {
  screen
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import onDocumentNavigation from "@/platform/windows/onDocumentNavigation";

import createPet from "./createPet";
import watchSleep from "./watchSleep";
import watchCursor from "./watchCursor";
import type IPetWindowHost from "./IPetWindowHost";

interface IDesktop {
  readonly window: BrowserWindow | undefined;
  interacting: () => boolean;
  open: () => void;
  close: () => void;
  hideForCapture: (signal: AbortSignal) => boolean;
}

/**
 * 管理桌面窗口从创建、就绪到关闭的完整生命周期。
 * @param main 用于确定目标显示器的主窗口。
 * @param host 应用提供的窗口隔离配置和页面加载方法。
 * @param failed 浮层异常关闭时通知庭院显示重试入口。
 * @returns 桌面窗口的启停、读取与临时隐藏接口。
 */
export default function createDesktop(main: BrowserWindow, host: IPetWindowHost, failed: () => void): IDesktop {
  let current: BrowserWindow | undefined;

  let ready = false;

  let hit: (() => boolean) | undefined;

  const pauses = new Set<AbortSignal>();

  watchSleep(hideForCapture);

  /**
   * 根据当前显示器重新计算可活动区域。
   * @returns 以屏幕逻辑像素表示的工作区。
   */
  function workArea(): Rectangle {
    return screen.getDisplayMatching(main.getBounds()).workArea;
  }

  /**
   * 主窗跨屏或显示器布局变化时同步宠物层。
   * @returns {void} 无返回值。
   */
  function fit(): void {
    if (current && !main.isDestroyed()) {
      current.setBounds(workArea());
    }
  }

  /**
   * 两只宠物全部收起或工具关闭时释放渲染进程。
   * @returns {void} 无返回值。
   */
  function close(): void {
    const win = current;

    current = undefined;
    hit = undefined;
    ready = false;
    win?.destroy();
  }

  /** 透明布局就绪后无焦点显示。 */
  function show(): void {
    if (current && ready && pauses.size === 0) {
      current.showInactive();
    }
  }

  /**
   * 按需创建共享窗口。仅当前窗口可以发送就绪信号。
   * @returns {void} 无返回值。
   */
  function open(): void {
    if (current) {
      return;
    }

    const win = createPet(workArea(), host);

    current = win;
    hit = watchCursor(win);
    const contents = win.webContents;

    /**
     * 载入失败时让关闭事件完成统一清理。
     * @returns {void} 无返回值。
     */
    function abort(): void {
      if (current !== win) {
        return;
      }

      win.destroy();
    }

    let timeout = setTimeout(abort, 20_000);

    contents.once("did-fail-load", abort);
    contents.once("render-process-gone", abort);
    onDocumentNavigation(contents, () => {
      if (current !== win) {
        return;
      }

      clearTimeout(timeout);
      timeout = setTimeout(abort, 20_000);
      ready = false;
      win.hide();
    });
    contents.ipc.on("pets:ready", (_event, success: unknown) => {
      if (current !== win) {
        return;
      }

      if (success !== true) {
        abort();

        return;
      }

      clearTimeout(timeout);
      ready = true;
      show();
    });
    screen.on("display-added", fit);
    screen.on("display-removed", fit);
    screen.on("display-metrics-changed", fit);
    main.on("moved", fit);
    main.on("resized", fit);
    win.once("closed", () => {
      clearTimeout(timeout);
      screen.off("display-added", fit);
      screen.off("display-removed", fit);
      screen.off("display-metrics-changed", fit);
      main.off("moved", fit);
      main.off("resized", fit);

      // 主动收起前已清除引用，只有意外关闭时才提示重试。
      if (current === win) {
        current = undefined;
        hit = undefined;
        ready = false;
        failed();
      }
    });
  }

  /**
   * 截图至滚动采集结束期间保持隐藏，覆盖中途加载完成的窗口。
   * @param signal 截图完成或取消时触发的信号。
   * @returns 是否隐藏了可见窗口，供采集流程判断是否需要等待合成器刷新。
   */
  function hideForCapture(signal: AbortSignal): boolean {
    if (signal.aborted || pauses.has(signal)) {
      return false;
    }

    pauses.add(signal);
    signal.addEventListener("abort", () => {
      pauses.delete(signal);
      show();
    }, {
      once: true
    });

    if (!current?.isVisible()) {
      return false;
    }

    current.hide();

    return true;
  }

  return {

    interacting() {
      return Boolean(current && hit?.());
    },
    get window() {
      return current;
    },
    open,
    close,
    hideForCapture
  };
}
