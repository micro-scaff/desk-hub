import {
  screen
} from "electron";
import type {
  Display
} from "electron";

/** 屏幕变更会让当前截图和预加载的空白浮层都失效。应用退出时清理监听。 */
export default function watchDisplays(cancel: () => void): () => void {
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
      cancel();
    }
  }

  screen.on("display-added", cancel);
  screen.on("display-removed", cancel);
  screen.on("display-metrics-changed", onMetricsChanged);

  return () => {
    screen.off("display-added", cancel);
    screen.off("display-removed", cancel);
    screen.off("display-metrics-changed", onMetricsChanged);
  };
}
