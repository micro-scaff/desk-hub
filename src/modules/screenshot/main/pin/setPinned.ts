import type {
  BrowserWindow
} from "electron";

/** 置顶与跨桌面相互独立，截屏浮层始终在贴图上层。 */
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
