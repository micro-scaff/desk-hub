import {
  ipcMain
} from "electron";
import type {
  WebContents
} from "electron";

import type TPinCommand from "../../types/TPinCommand";
import type TPinChange from "../../types/TPinChange";
import type IPinSet from "./IPinSet";
import type IPin from "./IPin";
import pinMenu from "./pinMenu";
import adjustPin from "./adjustPin";
import changePin from "./changePin";
import pinState from "./pinState";
import managePins from "./managePins";
import updatePins from "./updatePins";
import setWorkspace from "./pinWorkspace";

/**
 * 注册单个贴图窗口可用的状态读取、编辑、移动和关闭通道。
 * @param set 按发送窗口编号查找贴图的集合。
 * @returns {void} 无返回值。
 */
export default function registerPinWindow(set: IPinSet): void {
  const {
    pins
  } = set;

  function self(sender: WebContents): IPin {
    const pin = pins.get(sender.id);

    if (!pin || pin.win.webContents !== sender) {
      throw new Error("贴图已失效。");
    }

    return pin;
  }

  ipcMain.handle("pin:state", ({
    sender
  }) => {
    return pinState(set, self(sender));
  });
  ipcMain.handle("pin:workspace", ({
    sender
  }, active: boolean) => {
    setWorkspace(self(sender), active);
  });
  ipcMain.handle("pin:image", ({
    sender
  }) => {
    const {
      png
    } = self(sender);

    if (!png) {
      throw new Error("贴图没有图片。");
    }

    return png;
  });
  ipcMain.handle("pin:change", async ({
    sender
  }, action: TPinChange) => {
    const pin = self(sender);

    if (pin.busy || (pin.workspace && action.kind !== "annotate")) {
      throw new Error("请等待当前操作完成。");
    }

    pin.busy = true;

    try {
      await changePin(set, pin, action);
      updatePins(set);
    } finally {
      pin.busy = false;
    }
  });
  ipcMain.on("pin:menu", ({
    sender
  }) => {
    const pin = pins.get(sender.id);

    if (pin && !pin.workspace) {
      pinMenu(pin, set);
    }
  });
  ipcMain.handle("pin:adjust", ({
    sender
  }, action: TPinCommand, delta: number) => {
    const pin = self(sender);

    if (pin.workspace && action !== "toggle" && action !== "opacity") {
      throw new Error("请先完成贴图标注。");
    }

    const view = adjustPin(pin, action, delta);

    sender.send("pin:state", pinState(set, pin));

    if (action === "toggle") {
      updatePins(set);
    }

    return view;
  });
  ipcMain.on("pin:move", ({
    sender
  }, x: number, y: number) => {
    const pin = pins.get(sender.id);

    if (
      !pin ||
      [
        x,
        y
      ].some(value => {
        return !(Number.isSafeInteger(value) && Math.abs(value) < 1_000_000);
      })
    ) {
      return;
    }

    if (pin.selected) {
      const current = pin.win.getBounds();

      managePins(set, {
        kind: "move",
        x: x - current.x,
        y: y - current.y
      });
    } else {
      pin.win.setPosition(x, y);
    }
  });
  ipcMain.on("pin:pass", ({
    sender
  }, active: boolean) => {
    const pin = pins.get(sender.id);

    if (pin) {
      const ignore = active && (pin.background ?? set.background) === "pass";

      pin.passthrough = ignore;
      pin.win.setIgnoreMouseEvents(ignore, {
        forward: ignore
      });
    }
  });
  ipcMain.on("pin:close", ({
    sender
  }) => {
    pins.get(sender.id)?.win.close();
  });
}
