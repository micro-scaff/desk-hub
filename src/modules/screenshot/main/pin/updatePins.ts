import type IPinSet from "./IPinSet";
import pinState from "./pinState";

/**
 * 将贴图可见性与预览状态同步到窗口，退出隔离显示后恢复原有隐藏设置。
 * @param set 包含当前选择和分组状态的贴图集合。
 * @returns {void} 无返回值。
 */
export default function updatePins(set: IPinSet): void {
  if (
    set.solo &&
    [
      ...set.pins.values()
    ].every(p => {
      return !p.selected;
    })
  ) {
    set.solo = false;
  }

  for (const pin of set.pins.values()) {
    const {
      win
    } = pin;

    if (pin.loading || win.isDestroyed()) {
      continue;
    }

    const show = set.solo ? pin.selected : !pin.hidden;

    if (win.isVisible && win.isVisible() !== show) {
      if (show) {
        win.showInactive();
      } else {
        win.hide();
      }
    }

    if (pin.passthrough && (pin.background ?? set.background) !== "pass") {
      win.setIgnoreMouseEvents(false);
      pin.passthrough = false;
    }

    win.webContents.send?.("pin:state", pinState(set, pin));
  }

  const main = set.main();

  if (!main.isDestroyed?.() && main.webContents) {
    main.webContents.send("pin:update");
  }
}
