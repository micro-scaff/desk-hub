import type {
  BrowserWindow
} from "electron";

/** 贴图层级低于截图浮层。macOS 全屏桌面也能看到置顶的贴图。 */
export default function setPinned(win: BrowserWindow, pinned: boolean): void {
  win.setAlwaysOnTop(pinned, "floating");

  if (process.platform === "darwin") {
    win.setVisibleOnAllWorkspaces(pinned, {
      visibleOnFullScreen: pinned,
      skipTransformProcessType: true
    });
  } else {
    win.setSkipTaskbar(pinned);
  }
}
