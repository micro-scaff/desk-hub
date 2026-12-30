import {
  app,
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  WebContents
} from "electron";

import {
  isDeepStrictEqual
} from "node:util";
import {
  join
} from "node:path";

import onDocumentNavigation from "@/platform/windows/onDocumentNavigation";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import type {
  registerSettings
} from "../settings";
import type ISnapshot from "./ISnapshot";
import prepareImport from "./prepareImport";
import persistImport from "./persistImport";
import verifyImages from "./images/verifyImages";
import readSnapshot from "./readSnapshot";
import transferFile from "./transferFile";
import verifySelection from "./verifySelection";

interface IHost extends ReturnType<typeof registerSettings> {
  isNoteOpen: (id: string) => boolean;
  updateTasks: (value: unknown) => void;
  refreshAgenda: () => void;
  refreshPets: () => void;
}

/**
 * 注册迁移通道，校验通过并备份成功后才原子提交所选类别。
 * @param main 负责选择文件和确认导入的主窗口。
 * @param host 提供设置、便签状态与导入后同步操作的宿主。
 * @returns {void} 无返回值。
 */
export default function registerTransfer(main: BrowserWindow, host: IHost): void {
  let pending: Awaited<ReturnType<typeof prepareImport>> | undefined;

  let choosing = false;

  let navigation = 0;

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
    navigation++;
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

      pending = await prepareImport(snapshot(), file.data, file.name, process.platform === "darwin", join(app.getPath("userData"), "resources"));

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
  ipcMain.handle("transfer:apply", async ({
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

    choosing = true;

    try {
      const revision = navigation;

      const backup = await transferFile.encode(current);

      await verifyImages(plan.images, keys, join(app.getPath("userData"), "resources"));

      if (main.isDestroyed() || revision !== navigation) {
        throw new Error("导入窗口已变化，请重新选择文件。");
      }

      if (!isDeepStrictEqual(snapshot(), current)) {
        throw new Error("准备备份期间本机数据已变化，请重新选择文件并确认。");
      }

      verifySelection(plan, keys, current, host.isNoteOpen);

      const persist = (): void => {
        persistImport(plan, keys, backup, app.getPath("userData"));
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
    } finally {
      choosing = false;
    }
  });
}
