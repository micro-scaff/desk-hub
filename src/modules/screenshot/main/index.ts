import {
  app,
  screen
} from "electron";

import type TScrollHandler from "@/shared/contracts/capture/TScrollHandler";

import type ICaptureHost from "./ICaptureHost";
import type ICaptureService from "./ICaptureService";
import config from "./output/config";
import saveCaptured from "./output/saveCaptured";
import overlayPool from "./overlayPool";
import registerActions from "./registerActions";
import capturePlan from "./screens/capturePlan";
import captureTiming from "./screens/captureTiming";
import type ICaptureOptions from "../types/ICaptureOptions";
import {
  registerPins
} from "./pin";
import restoreMain from "./screens/restoreMain";
import createSelection from "./screens/createSelection";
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
 * 统一调度普通与滚动截图，成功后处理保存与使用事件。
 * @param host 应用提供的窗口工厂与跨工具回调。
 * @returns 截图服务。
 */
export function registerCapture(host: ICaptureHost): ICaptureService {
  const pool = overlayPool(host.createOverlay);

  const overlays = createOverlays(pool.take);

  const plan = capturePlan();

  let enabled = false;

  let active: AbortController | undefined;

  let quitting = false;

  const session = {
    pinned: false,
    scroll: false,
    hideMainWindow: false
  };

  const selection = createSelection(overlays, session);

  function cancel(): void {
    active?.abort();
    overlays.finish();
  }

  function prepare(): void {
    if (enabled && !quitting && !active) {
      pool.prepare();
    }
  }

  async function capture(run?: TScrollHandler, tray = false, options: ICaptureOptions = {}): Promise<Uint8Array | undefined> {
    if (active || quitting) {
      return;
    }

    const prefs = config.get();

    session.scroll = Boolean(run);
    session.hideMainWindow = prefs.hideMainWindow;
    session.pinned = false;
    selection.reset();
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
        detectWindows: prefs.detectWindows && !run && !options.repeat && options.size === undefined,
        getPetWindow: host.getPetWindow,
        overlayHidden: host.prepareForCapture?.(signal, prefs.keepDesktopPets),
        onHide: () => {
          wasFocused = main.isFocused();
        },
        tray,
        signal
      }).then(plan.prepare);

      const result = await overlays.show(pending, plan.displayId, mark);

      if (result || session.pinned) {
        plan.confirm();
      }

      const completed = run && !signal.aborted ? await selection.finish(pending, run, signal) : result;

      await saveCaptured(completed, Boolean(run), signal);

      if ((completed || session.pinned) && !signal.aborted) {
        host.onCaptured?.();
      }

      return signal.aborted ? undefined : completed;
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

      if (!quitting) {
        restoreMain(main, wasFocused, session.pinned);
      }

      prepare();
    }
  }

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
      session.pinned = true;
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
    capture: capture.bind(undefined, undefined, false),
    session
  });

  return {
    async start(tray) {
      await capture(undefined, tray);
    },
    startScroll: capture,
    selectRegion: selection.select,
    setEnabled: next => {
      enabled = next;
      next ? prepare() : pool.clear();
    }
  };
}
