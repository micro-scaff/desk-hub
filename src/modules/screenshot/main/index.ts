/** 统一调度普通截图、滚动采集与贴图的窗口生命周期。 */
import {
  app
} from "electron";

import type ICaptureHost from "./ICaptureHost";
import type ICaptureService from "./ICaptureService";
import type IScrollRegion from "./IScrollRegion";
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

/**
 * 主窗口、托盘和快捷键共享同一条截图流程，同时只允许一次采集。
 * @param host 应用提供的窗口工厂和联动回调。
 * @returns 启动截图和按需启用待命窗口的接口。
 */
export function registerCapture(host: ICaptureHost): ICaptureService {
  const pool = overlayPool(host.createOverlay);

  const overlays = createOverlays(pool.take);

  let enabled = false;

  let active: AbortController | undefined;

  let quitting = false;

  let scrolling = false;

  let pinned = false;

  let target: IScrollRegion | undefined;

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

  /**
   * 暂时收起桌面浮层。结束或取消时中止未完成的采集，忽略迟到的图像并恢复桌面。
   * @param scroll 是否采集滚动长图。
   * @param tray 是否从托盘启动。
   * @returns 采集的图片数据，取消时为空。
   */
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
        overlayHidden: host.hideForCapture?.(signal),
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
