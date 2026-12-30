import type {
  BrowserWindow
} from "electron";

import {
  setTimeout as wait
} from "node:timers/promises";

import readScreens from "@/platform/screens/readScreens";
import type IScreenImage from "@/platform/screens/IScreenImage";

import type {
  createOverlays
} from "../overlays";
import clearMain from "./clearMain";
import withWindows from "./withWindows";
import windowHints from "./windowHints";
import needsPermission from "./needsPermission";
import hideOverlay from "./hideOverlay";
import showOverlays from "./showOverlays";
import loadMacCapture from "./loadMacCapture";
import macScreens from "./macScreens";

/**
 * 原生取屏可能只过滤了主窗。回退时临时透明，避免改变原有层级。
 * @param visible 当前可见的截图浮层。
 * @param restoreOverlays 取屏后恢复各浮层的回调。
 * @param main 本次需要临时隐藏的主窗口。
 * @param id 待刷新的显示器编号。
 * @param signal 刷新任务的取消信号。
 * @param detect 是否收集自动选窗信息。
 * @param getPetWindow 获取桌面宠物浮层的可选回调。
 * @returns 目标显示器的新画面，未取得时返回 undefined。
 */
async function fallback(
    visible: BrowserWindow[],
    restoreOverlays: () => Promise<void>,
    main: BrowserWindow | undefined,
    id: number,
    signal: AbortSignal,
    detect: boolean,
    getPetWindow?: () => BrowserWindow | undefined
): Promise<IScreenImage | undefined> {
  const restoreMain = main && clearMain(main, signal);

  try {
    for (const win of visible) {
      hideOverlay(win, "refresh");
    }

    await wait(50, undefined, {
      signal
    });

    if (visible.some(win => {
      return !win.isDestroyed() && win.isVisible();
    })) {
      throw new Error("未能收起所有截图浮层。");
    }

    const [
      next
    ] = await withWindows(detect, main ? [
      ...visible,
      main
    ] : visible, signal, readScreens(signal, id, true), getPetWindow);

    return next;
  } finally {
    try {
      if (!signal.aborted) {
        await restoreOverlays();
      }
    } finally {

      restoreMain?.();
    }
  }
}

/**
 * 只更新发起刷新的屏幕，其他屏幕上的标注、选区始终保持原样。
 * @param overlays 当前截图的浮层集合。
 * @param getExcludedMain 获取本轮取屏需要排除的主窗口。
 * @param getPetWindow 获取自动选窗需要跳过的桌宠浮层。
 * @returns 按浮层编号刷新图片及其窗口候选的函数。
 */
export default function refreshOverlay(overlays: ReturnType<typeof createOverlays>, getExcludedMain?: () => BrowserWindow | undefined, getPetWindow?: () => BrowserWindow | undefined) {

  // 每轮截图共用一个信号。上一轮取消后未返回的系统取屏不能阻塞下一轮。
  const refreshing = new WeakSet<AbortSignal>();

  return async (id: number, signal?: AbortSignal, detect = false) => {
    const frame = overlays.frame(id);

    if (!signal || !frame?.ready || !frame.image || refreshing.has(signal)) {
      throw new Error("截图窗口不可用，请稍后重试。");
    }

    signal.throwIfAborted();
    const visible = overlays.windows().filter(win => {
      return win.isVisible();
    });

    refreshing.add(signal);

    try {
      const candidate = getExcludedMain?.();

      const main = candidate && !candidate.isDestroyed() && candidate.isVisible() && !candidate.isMinimized() ? candidate : undefined;

      const binding = loadMacCapture();

      let next: IScreenImage | undefined;

      if (binding) {
        const exclude = main ? [
          ...visible,
          main
        ] : visible;

        const images = await withWindows(detect, exclude, signal, macScreens(binding, signal, exclude, frame.displayId), getPetWindow);

        next = images?.[0];
      }

      const restoreOverlays = async (): Promise<void> => {
        try {
          await showOverlays(visible.filter(win => {
            return !win.isDestroyed();
          }), frame.window);
        } catch (error) {

          // 浮层不可用时用户无法再取消，结束本轮以便归还主窗、桌宠和快捷键。
          if (!signal.aborted && frame === overlays.frame(id)) {
            overlays.finish(undefined, error instanceof Error ? error : new Error("截图浮层恢复失败，请重试。"));
          }

          throw error;
        }
      };

      signal.throwIfAborted();
      next ??= await fallback(visible, restoreOverlays, main, frame.displayId, signal, detect, getPetWindow);
      signal.throwIfAborted();

      if (!next || needsPermission() || frame !== overlays.frame(id)) {
        throw new Error("未能重新获取屏幕，请检查录屏权限。");
      }

      frame.image = next;

      return {
        ...windowHints(next),
        bytes: next.bytes,
        mime: next.mime
      };
    } finally {
      refreshing.delete(signal);
    }
  };
}
