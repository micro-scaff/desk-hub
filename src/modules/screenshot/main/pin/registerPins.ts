import {
  ipcMain,
  dialog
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

/** 原截屏与用户直接粘贴分开验证。仅主窗口可查询和管理其他贴图。 */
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
        recordOutput(png, "pin");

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

    if (action.kind === "close" || action.kind === "forget") {
      const {
        response
      } = await dialog.showMessageBox(set.main(), {
        type: "warning",
        title: "贴图管理",
        message: action.kind === "close" ? "关闭选中贴图？未保存的内容将丢失。" : "删除所选存档？当前贴图不受影响。",
        buttons: [
          "取消",
          action.kind === "close" ? "关闭贴图" : "删除存档"
        ],
        defaultId: 0,
        cancelId: 0
      });

      if (response !== 1) {
        return;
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
