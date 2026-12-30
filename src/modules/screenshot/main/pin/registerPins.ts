import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  Rectangle,
  WebContents
} from "electron";

import type TPinSource from "../../types/TPinSource";
import type TPinManage from "../../types/TPinManage";
import registerPinWindow from "./registerPinWindow";
import recordOutput from "../output/recordOutput";
import type IPinSet from "./IPinSet";
import managePins from "./managePins";
import pinPanel from "./pinPanel";
import updatePins from "./updatePins";
import openPin from "./openPin";
import resolvePin from "./resolvePin";
import pinTray from "./pinTray";

interface IPinHost {
  create: (bounds: Rectangle) => BrowserWindow;
  getMainWindow: () => BrowserWindow;
  frame: (id: number) => {
    displayId: number;
    ready: boolean;
  } | undefined;
  finish: () => void;
}

/**
 * 注册截图转贴图、剪贴板贴图和跨窗口管理操作，分别校验来源。
 * @param host 应用提供的窗口工厂、截图帧查询与会话结束回调。
 * @returns {void} 无返回值。
 */
export default function registerPins(host: IPinHost): void {
  const set: IPinSet = {
    pins: new Map(),
    groups: [],
    solo: false,
    background: "light",
    main: host.getMainWindow
  };

  const {
    pins
  } = set;

  const open = openPin(set, host.create);

  const pending = new Set<number>();

  function authorize(sender: WebContents): void {
    if (sender !== set.main().webContents) {
      throw new Error("请在主窗口管理贴图。");
    }
  }

  const add = async (source: TPinSource): Promise<void> => {
    const data = await resolvePin(source);

    if (data) {
      await open({
        data
      });
    }
  };

  pinTray.paste = () => {
    return add({
      kind: "clipboard"
    });
  };

  pinTray.restore = () => {
    managePins(set, {
      kind: "showAll"
    });
    updatePins(set);
  };

  ipcMain.handle("pin:create", async ({
    sender
  }, png: Uint8Array, box: Rectangle) => {
    const {
      id
    } = sender;

    const frame = host.frame(id);

    if ((sender !== set.main().webContents && !frame?.ready) || pending.has(id) || !(png instanceof Uint8Array) || !box) {
      throw new Error("请在有效的截图窗口中操作。");
    }

    pending.add(id);

    try {
      const valid = (): boolean => {
        return !sender.isDestroyed() && (!frame || host.frame(id) === frame);
      };

      if (
        await open({
          data: png,
          box,
          displayId: frame?.displayId,
          valid
        })
      ) {
        recordOutput(png, "pin", Boolean(frame));

        if (frame) {
          host.finish();
        }
      }
    } finally {
      pending.delete(id);
    }
  });
  ipcMain.handle("pin:add", async ({
    sender
  }, source: TPinSource) => {
    if (pins.get(sender.id)?.win.webContents !== sender) {
      authorize(sender);
    }

    if (pending.has(sender.id)) {
      throw new Error("请等待当前贴图完成。");
    }

    pending.add(sender.id);

    try {
      await add(source);
    } finally {
      pending.delete(sender.id);
    }
  });
  ipcMain.handle("pin:panel", async ({
    sender
  }) => {
    authorize(sender);
    const {
      default: archives
    } = await import("./pinArchives");

    return pinPanel(set, await archives.list());
  });
  ipcMain.handle("pin:manage", async ({
    sender
  }, action: TPinManage) => {
    authorize(sender);

    if ((action.kind === "close" || action.kind === "forget") && action.confirmed !== true) {
      throw new Error("请先确认操作。");
    }

    if (action.kind === "close") {

      // 其他贴图窗口也能切换选中状态，只允许关闭用户确认时看到的那批贴图。
      const selected: number[] = [];

      for (const [
        id,
        pin
      ] of pins) {
        if (pin.selected && !pin.loading) {
          selected.push(id);
        }
      }

      if ("group" in action || selected.length === 0 || !Array.isArray(action.ids) || action.ids.length !== selected.length ||
        selected.some((id, index) => {
          return action.ids[index] !== id;
        })) {
        throw new Error("选中的贴图已变化，请重新确认。");
      }
    }

    if ([
      "archive",
      "restore",
      "forget"
    ].includes(action.kind)) {
      const {
        default: archives
      } = await import("./pinArchives");

      await archives.run(set, action, open);
    } else {
      managePins(set, action);
    }

    updatePins(set);
  });

  registerPinWindow(set);
}
