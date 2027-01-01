/**
 * 统一管理截图会话，确保当次显示后即可为下一次准备空白页面。
 */
import {
  screen
} from "electron";

import type TScrollHandler from "@/shared/contracts/capture/TScrollHandler";

import type ICaptureHost from "./ICaptureHost";
import type ICaptureService from "./ICaptureService";
import config from "./output/config";
import saveCaptured from "./output/saveCaptured";
import captureWindows from "./captureWindows";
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
  needsPermission,
  takeScreens,
  requestPermission
} from "./screens";

/**
 * 统一调度普通与滚动截图，成功后处理保存与使用事件。
 * @param host 应用提供的窗口工厂与跨工具回调。
 * @returns 截图服务。
 */
export function registerCapture(host: ICaptureHost): ICaptureService {
  const plan = capturePlan();

  let active: AbortController | undefined;

  const session = {
    pinned: false,
    scroll: false,
    hideMainWindow: false
  };

  const windows = captureWindows(host.createOverlay, session, () => {
    return active;
  }, plan.reset);

  const {
    overlays
  } = windows;

  const selection = createSelection(overlays, session);

  /**
   * 调度本轮截图，倒计时与系统采集分别计时。
   * @param run 滚动截图回调。
   * @param tray 是否需要等待托盘收起。
   * @param options 当前截图的选区与倒计时选项。
   * @param start 应用收到快捷键的时刻，单位为毫秒。
   * @returns 交付的成图，取消或未提交时为空。
   */
  async function capture(run?: TScrollHandler, tray = false, options: ICaptureOptions = {}, start?: number): Promise<Uint8Array | undefined> {
    let mark = captureTiming(start);

    if (active || windows.quitting) {
      mark?.("busy");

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
        mark = captureTiming();
      }

      signal.throwIfAborted();
      mark?.("start");

      const pending = takeScreens({
        ...session,
        main,
        mark,
        detectWindows: prefs.detectWindows && !run && !options.repeat && options.size === undefined,
        getPetWindow: host.getPetWindow,
        getOverlays: overlays.windows,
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

      mark?.("failed");

      if (needsPermission()) {
        await requestPermission();

        return;
      }

      throw error;
    } finally {
      active.abort();
      active = undefined;

      if (!windows.quitting) {
        restoreMain(main, wasFocused, session.pinned);
      }

      windows.prepare();
    }
  }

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
    waitForActivation: windows.waitForActivation,
    capture: capture.bind(undefined, undefined, false),
    session
  });

  return {

    /**
     * 保留普通截图入口的调用方式和完成时机。
     * @param tray 是否从托盘启动。
     * @param start 本轮计时起点，单位为毫秒。
     * @returns 已完成本轮截图的信号。
     */
    async start(tray, start) {
      await capture(undefined, tray, undefined, start);
    },
    startScroll: capture,
    selectRegion: selection.select,
    setEnabled: windows.setEnabled
  };
}
