/** 管理桌面浮层的创建、重新加载、系统休眠和截图可见性。 */
import {
  screen
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import onDocumentNavigation from "../../platform/windows/onDocumentNavigation";
import createPet from "./createPet";
import createDesktopVisibility from "./createDesktopVisibility";
import watchSleep from "../watchers/watchSleep";
import watchCursor from "../watchers/watchCursor";
import type IPetWindowHost from "../../types/host/IPetWindowHost";

interface IDesktop {
  readonly window: BrowserWindow | undefined;
  interacting: () => boolean;
  open: () => void;
  close: () => void;
  prepareForCapture: (signal: AbortSignal, keepVisible: boolean) => boolean;
}

/**
 * 管理共用的透明宠物窗口，跟随主窗口切换显示器，并在截图期间按设置控制显隐。
 * @param main 用于确定目标显示器的主窗口。
 * @param host 应用提供的窗口隔离配置和页面加载方法。
 * @param failed 浮层异常关闭时通知庭院显示重试入口。
 * @returns 桌面窗口的启停、读取与临时隐藏接口。
 */
export default function createDesktop(main: BrowserWindow, host: IPetWindowHost, failed: () => void): IDesktop {
  let current: BrowserWindow | undefined;

  let ready = false;

  let cursor: ReturnType<typeof watchCursor> | undefined;

  const passiveCaptures = new Set<AbortSignal>();

  const visibility = createDesktopVisibility(() => {
    return ready ? current : undefined;
  });

  watchSleep(visibility.pause);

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
   * 宠物全部收起或工具关闭时释放渲染进程。
   * @returns {void} 无返回值。
   */
  function close(): void {
    const win = current;

    current = undefined;
    cursor = undefined;
    ready = false;
    win?.destroy();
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
    cursor = watchCursor(win, passiveCaptures.size > 0);
    const contents = win.webContents;

    function abort(): void {
      if (current === win) {
        win.destroy();
      }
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
      visibility.show();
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
        cursor = undefined;
        ready = false;
        failed();
      }
    });
  }

  /**
   * 保留宠物时只暂停鼠标交互，防止右键取消截图触发宠物移动。
   * @param signal 截图完成或取消时触发的信号。
   * @param keepVisible 是否保留桌面上已有的宠物。
   * @returns 是否隐藏了可见窗口，供采集流程判断是否需要等待合成器刷新。
   */
  function prepareForCapture(signal: AbortSignal, keepVisible: boolean): boolean {
    if (signal.aborted || passiveCaptures.has(signal)) {
      return false;
    }

    if (keepVisible) {

      // 上一轮截图可能仍在退出，不能提前恢复点击和右键定位。
      passiveCaptures.add(signal);
      signal.addEventListener("abort", () => {
        passiveCaptures.delete(signal);
        cursor?.setPassive(passiveCaptures.size > 0);
      }, {
        once: true
      });
      cursor?.setPassive(true);

      return false;
    }

    const hidden = visibility.pause(signal);

    if (hidden && current?.isVisible()) {
      throw new Error("桌面宠物未能隐藏，请重试。");
    }

    return hidden;
  }

  return {

    interacting() {
      return cursor?.interacting() ?? false;
    },
    get window() {
      return current;
    },
    open,
    close,
    prepareForCapture
  };
}
