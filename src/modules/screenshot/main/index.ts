import {
  app,
  screen
} from "electron";

import type ICaptureHost from "./ICaptureHost";
import type ICaptureService from "./ICaptureService";
import type IScrollRegion from "./IScrollRegion";
import config from "./output/config";
import overlayPool from "./overlayPool";
import registerActions from "./registerActions";
import capturePlan from "./screens/capturePlan";
import captureTiming from "./screens/captureTiming";
import type ICaptureOptions from "../types/ICaptureOptions";
import {
  registerPins
} from "./pin";
import finishSelection from "./screens/finishSelection";
import {
  createOverlays
} from "./overlays";
import {
  needsPermission,
  takeScreens,
  requestPermission,
  watchDisplays
} from "./screens";

export function registerCapture(host: ICaptureHost): ICaptureService {
  const pool = overlayPool(host.createOverlay);

  const overlays = createOverlays(pool.take);

  const plan = capturePlan();

  let enabled = false;

  let active: AbortController | undefined;

  let quitting = false;

  const session = {
    scroll: false,
    hideMainWindow: false
  };

  let pinned = false;

  const scrollSelection: { current?: IScrollRegion } = {};

  function cancel(): void {
    active?.abort();
    overlays.finish();
  }

  function prepare(): void {
    if (enabled && !quitting && !active) {
      pool.prepare();
    }
  }

  async function capture(scroll = false, tray = false, options: ICaptureOptions = {}): Promise<Uint8Array | undefined> {
    if (active || quitting) {
      return;
    }

    session.scroll = scroll;
    session.hideMainWindow = config.get().hideMainWindow;
    pinned = false;
    delete scrollSelection.current;
    plan.begin(options, options.size === undefined ? undefined : screen.getDisplayNearestPoint(screen.getCursorScreenPoint()));
    const main = host.getMainWindow();

    let wasFocused: boolean | undefined;

    active = new AbortController();
    const {
      signal
    } = active;

    try {
      if (options.delay !== undefined) {
        await plan.countdown(active, value => {
          if (!main.isDestroyed()) {
            main.webContents.send("capture:countdown", value);
          }
        }, options.delay);
      }

      signal.throwIfAborted();
      const mark = captureTiming();

      const pending = takeScreens({
        ...session,
        main,
        mark,
        overlayHidden: host.hideForCapture?.(signal),
        onHide: () => {
          wasFocused = main.isFocused();
        },
        tray,
        signal
      }).then(plan.prepare);

      const result = await overlays.show(pending, plan.displayId, mark);

      if (result || pinned) {
        plan.confirm();
      }

      if (scroll && !signal.aborted) {
        return await finishSelection(pending, scrollSelection.current, host, signal);
      }

      return result;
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

      // 只恢复本轮实际收起的主窗，避免将后台窗口带到前台。
      if (!quitting && wasFocused !== undefined && !main.isDestroyed() && !main.isVisible()) {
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
    plan.reset();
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
      pinned = true;
      overlays.finish();
    }
  });
  registerActions({
    host,
    overlays,
    plan,
    signal: () => {
      return active?.signal;
    },
    waitForActivation: pool.waitForActivation,
    capture,
    session,
    select: (box, displayId) => {
      scrollSelection.current = {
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
