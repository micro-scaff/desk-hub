import {
  powerMonitor,
  screen
} from "electron";
import type {
  Display
} from "electron";

import loadMacCapture from "./loadMacCapture";

/** 屏幕变更会让当前截图和预加载的空白浮层都失效。应用退出时清理监听。 */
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
