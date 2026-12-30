import {
  powerMonitor,
  screen
} from "electron";
import type {
  Display
} from "electron";

import loadMacCapture from "./loadMacCapture";

/**
 * 监听显示器连接、缩放和旋转变化，并在系统唤醒时刷新原生缓存。
 * @param cancel 屏幕布局失效时取消截图并重建待命窗口的回调。
 * @returns 移除屏幕与电源事件监听的清理函数。
 */
export default function watchDisplays(cancel: () => void): () => void {
  function changed(): void {
    loadMacCapture.invalidateDisplays();
    cancel();
  }

  function onMetricsChanged(_event: Electron.Event, _display: Display, changes: string[]): void {

    // macOS 浮层可能隐藏程序坞，仅工作区变化时保留当前截图。
    if (
      changes.some(key => {
        return [
          "bounds",
          "scaleFactor",
          "rotation"
        ].includes(key);
      })
    ) {
      changed();
    }
  }

  if (process.platform === "darwin") {
    powerMonitor.on("resume", loadMacCapture.invalidateDisplays);
  }

  screen.on("display-added", changed);
  screen.on("display-removed", changed);
  screen.on("display-metrics-changed", onMetricsChanged);

  return () => {
    if (process.platform === "darwin") {
      powerMonitor.off("resume", loadMacCapture.invalidateDisplays);
    }

    screen.off("display-added", changed);
    screen.off("display-removed", changed);
    screen.off("display-metrics-changed", onMetricsChanged);
  };
}
