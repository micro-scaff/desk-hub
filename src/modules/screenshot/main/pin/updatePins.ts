import type IPinSet from "./IPinSet";
import pinState from "./pinState";

/** Solo 只临时覆盖可见性，退出后恢复各窗口原来状态。 */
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
