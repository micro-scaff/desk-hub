import type {
  BrowserWindow
} from "electron";

/**
 * 分别设置贴图置顶状态与跨桌面可见性，保留截图浮层的优先级。
 * @param win 要调整的贴图窗口。
 * @param pinned 是否保持窗口置顶。
 * @param spaces 是否在 macOS 各桌面空间显示。
 * @returns {void} 无返回值。
 */
export default function setPinned(win: BrowserWindow, pinned: boolean, spaces = true): void {
  win.setAlwaysOnTop(pinned, "floating");

  if (process.platform === "darwin") {
    win.setVisibleOnAllWorkspaces(spaces, {
      visibleOnFullScreen: spaces,
      skipTransformProcessType: true
    });
  } else {
    win.setSkipTaskbar(pinned);
  }
}
