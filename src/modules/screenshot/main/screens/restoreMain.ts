import type {
  BrowserWindow
} from "electron";

/**
 * 只恢复本轮截图实际收起的主窗口，避免无故改变前台焦点。
 * @param main 截图开始前的应用主窗口。
 * @param wasFocused 收起时是否有焦点，未收起时为 undefined。
 * @param pinned 本次截图是否已转为贴图。
 * @returns {void} 无返回值。
 */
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
