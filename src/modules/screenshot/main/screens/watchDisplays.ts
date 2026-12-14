import {
  screen
} from "electron";
import type {
  Display
} from "electron";

/** 截图期间监听显示器变更。原图坐标失效时，取消本次截图并由调用方清理监听。 */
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
