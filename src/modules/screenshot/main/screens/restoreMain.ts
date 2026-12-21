import type {
  BrowserWindow
} from "electron";

/** 只恢复本轮实际收起的主窗，避免将后台窗口带到前台。 */
export default function restoreMain(main: BrowserWindow, wasFocused: boolean | undefined, pinned: boolean): void {
  if (wasFocused === undefined || main.isDestroyed() || main.isVisible()) {
    return;
  }

  if (wasFocused && !pinned) {
    main.show();
  } else {
    main.showInactive();
  }
}
