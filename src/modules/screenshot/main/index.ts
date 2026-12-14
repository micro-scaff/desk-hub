import {
  app
} from "electron";
import type {
  Rectangle
} from "electron";

import type ICaptureHost from "./ICaptureHost";
import overlayPool from "./overlayPool";
import registerActions from "./registerActions";
import {
  registerPins
} from "./pin";
import {
  captureScroll
} from "./scroll";
import {
  createOverlays
} from "./overlays";
import {
  needsPermission,
  takeScreens,
  requestPermission,
  watchDisplays
} from "./screens";

interface ICaptureService {
  start: (fromTray?: boolean) => Promise<void>;
  setEnabled: (enabled: boolean) => void;
}

/** 主窗口、托盘和快捷键共享同一条截图流程，同时只允许一次采集。 */
export function registerCapture(host: ICaptureHost): ICaptureService {
  const pool = overlayPool(host.createOverlay);

  const overlays = createOverlays(pool.take);

  let enabled = false;

  let active: AbortController | undefined;

  let quitting = false;

  let scrolling = false;

  let pinned = false;

  let target:
    | {
        box: Rectangle;
        displayId: number;
      }
    | undefined;

  function region(): typeof target {
    return target;
  }

  function cancel(): void {
    active?.abort();
    overlays.finish();
  }

  function prepare(): void {
    if (enabled && !quitting && !active) {
      pool.prepare();
    }
  }

  async function capture(scroll = false, tray = false): Promise<Uint8Array | undefined> {
    if (active || quitting) {
      return;
    }

    scrolling = scroll;
    pinned = false;
    target = undefined;
    const main = host.getMainWindow();

    const restore = main.isVisible() && !main.isMinimized();

    const wasFocused = main.isFocused();

    active = new AbortController();
    const {
      signal
    } = active;

    try {
      const pending = takeScreens({
        main,
        hide: restore,
        tray,
        scroll,
        signal
      });

      const result = await overlays.show(pending);

      const selected = region();

      if (!scroll || !selected) {
        return result;
      }

      const screens = await pending;

      const first = screens.find(item => {
        return item.display.id === selected.displayId;
      });

      if (first) {
        return await captureScroll(first, selected.box, host.createScrollBar, signal);
      }
    } catch (error) {
      if (signal.aborted) {
        return;
      }

      if (needsPermission()) {
        await requestPermission();

        return;
      }

      throw error;
    } finally {

      // 加载失败或用户关闭窗口时，取消仍在等待的采集，不再处理迟到的系统图像。
      active.abort();
      active = undefined;

      // 还原截图前的可见性和焦点，后台发起的截图不抢占其他应用。
      if (!quitting && restore && !main.isDestroyed() && !main.isVisible()) {
        if (wasFocused && !pinned) {
          main.show();
        } else {
          main.showInactive();
        }
      }

      prepare();
    }
  }

  // 屏幕变更时待命窗口同样失效，按最新的显示器列表重新准备。
  const stopWatching = watchDisplays(() => {
    cancel();
    pool.clear();
    prepare();
  });

  app.once("before-quit", () => {
    quitting = true;
    stopWatching();
    pool.clear();
    cancel();
  });
  registerPins({
    create: host.createPin,
    getMainWindow: host.getMainWindow,
    frame: overlays.frame,
    finish: () => {

      // 贴图已接管键盘输入，恢复主窗口时避免抢走焦点。
      pinned = true;
      overlays.finish();
    }
  });
  registerActions({
    host,
    overlays,
    waitForActivation: pool.waitForActivation,
    capture,
    isScroll: () => {
      return scrolling;
    },
    select: (box, displayId) => {
      target = {
        box,
        displayId
      };
    }
  });

  return {
    start: async tray => {
      await capture(false, tray);
    },
    setEnabled: next => {
      enabled = next;

      if (enabled) {
        prepare();
      } else {
        pool.clear();
      }
    }
  };
}
