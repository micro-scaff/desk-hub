import {
  app,
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  WebContents
} from "electron";

import {
  join
} from "node:path";

import {
  pathFor
} from "@/platform/storage";
import onDocumentNavigation from "@/platform/windows/onDocumentNavigation";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import type {
  registerSettings
} from "../settings";
import type ISnapshot from "./ISnapshot";
import planImport from "./planImport";
import readSnapshot from "./readSnapshot";
import replaceFiles from "./replaceFiles";
import transferFile from "./transferFile";
import verifySelection from "./verifySelection";

interface IHost extends ReturnType<typeof registerSettings> {
  isNoteOpen: (id: string) => boolean;
  updateTasks: (value: unknown) => void;
  refreshAgenda: () => void;
  refreshPets: () => void;
}

export default function registerTransfer(main: BrowserWindow, host: IHost): void {
  let pending: ReturnType<typeof planImport> | undefined;

  let choosing = false;

  function authorize(sender: WebContents): void {
    if (main.isDestroyed() || sender !== main.webContents) {
      throw new Error("请在主窗口设置中迁移数据。");
    }

    if (choosing) {
      throw new Error("请先完成文件选择。");
    }
  }

  function snapshot(): ISnapshot {
    return readSnapshot(host.getSettings());
  }

  onDocumentNavigation(main.webContents, () => {
    pending = undefined;
  });
  ipcMain.handle("transfer:export", async ({
    sender
  }) => {
    authorize(sender);
    choosing = true;

    try {
      return await transferFile.save(main, snapshot);
    } finally {
      choosing = false;
    }
  });
  ipcMain.handle("transfer:preview", async ({
    sender
  }) => {
    authorize(sender);
    pending = undefined;
    choosing = true;

    try {
      const file = await transferFile.pick(main);

      if (!file) {
        return null;
      }

      pending = planImport(snapshot(), file.data, file.name, process.platform === "darwin");

      return pending.preview;
    } finally {
      choosing = false;
    }
  });
  ipcMain.on("transfer:cancel", ({
    sender
  }, token) => {
    if (!main.isDestroyed() && sender === main.webContents && pending?.preview.token === token) {
      pending = undefined;
    }
  });
  ipcMain.handle("transfer:apply", ({
    sender
  }, token: string, keys: TTransferKey[]) => {
    authorize(sender);
    const plan = pending;

    if (!plan || plan.preview.token !== token) {
      throw new Error("导入预览已失效，请重新选择文件。");
    }

    pending = undefined;
    const current = snapshot();

    verifySelection(plan, keys, current, host.isNoteOpen);

    const persist = (): void => {
      const files = keys.map(key => {
        return {
          path: pathFor(key),
          text: JSON.stringify(plan.next[key], null, 2)
        };
      });

      // 先备份再覆盖。任何一项替换失败，同时恢复本机存档和上一次备份。
      files.unshift({
        path: join(app.getPath("userData"), "backups", "before-import.csv"),
        text: transferFile.encode(current)
      });
      replaceFiles(files);
    };

    if (keys.includes("settings")) {
      try {
        host.saveSettings(plan.next.settings, persist);
      } catch (error) {
        if (error instanceof Error && error.message.includes("快捷键已被占用")) {
          throw new Error("文件中的截图快捷键已被占用。请重新导入并取消勾选应用设置，或先释放该快捷键。", {
            cause: error
          });
        }

        throw error;
      }
    } else {
      persist();
    }

    if (keys.includes("tasks")) {
      host.updateTasks(plan.next.tasks);
    }

    if (keys.includes("pets")) {
      host.refreshPets();
    }

    host.refreshAgenda();
    main.webContents.send("transfer:imported", keys);
  });
}
