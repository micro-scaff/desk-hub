import {
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  randomUUID
} from "node:crypto";
import {
  writeFile
} from "node:fs/promises";
import {
  extname
} from "node:path";

import t from "@/i18";
import onDocumentNavigation from "@/platform/windows/onDocumentNavigation";

import saveOutput from "./saveOutput";

/**
 * 保存单个文档或一批文档的转换结果。
 * @param main 主窗口。
 * @param onExported 输出全部写入成功的通知。
 * @returns {void} 无返回值。
 */
export default function registerOutput(main: BrowserWindow, onExported?: () => void): void {
  const {
    ipc
  } = main.webContents;

  const folders = new Map<string, {
    path: string;
    wrote: boolean;
    failed: boolean;
  }>();

  onDocumentNavigation(main.webContents, () => {
    folders.clear();
  });

  ipc.handle("office:save", async (_event, name: string, bytes: Uint8Array) => {
    const defaultPath = saveOutput.nameFor(name, bytes);

    const type = extname(defaultPath).slice(1);

    const {
      canceled, filePath
    } = await dialog.showSaveDialog(main, {
      title: t("common:saveAs"),
      defaultPath,
      filters: [
        {
          name: type.toUpperCase(),
          extensions: [
            type
          ]
        }
      ]
    });

    if (canceled || !filePath) {
      return false;
    }

    await writeFile(filePath, bytes);
    onExported?.();

    return true;
  });

  ipc.handle("office:begin-folder", async () => {
    const {
      canceled, filePaths
    } = await dialog.showOpenDialog(main, {
      title: t("common:chooseExportFolder"),
      properties: [
        "openDirectory",
        "createDirectory"
      ]
    });

    if (canceled || !filePaths[0]) {
      return null;
    }

    const token = randomUUID();

    folders.set(token, {
      path: filePaths[0],
      wrote: false,
      failed: false
    });

    return token;
  });
  ipc.handle("office:write", async (_event, token: string, name: string, bytes: Uint8Array) => {
    const folder = folders.get(token);

    if (!folder) {
      throw new Error("导出已结束，请重新选择文件夹。");
    }

    try {
      await saveOutput(folder.path, name, bytes);
      folder.wrote = true;
    } catch (error) {
      folder.failed = true;

      throw error;
    }
  });
  ipc.handle("office:end-folder", (_event, token: string, success?: boolean) => {
    const folder = folders.get(token);

    folders.delete(token);

    if (success === true && folder?.wrote && !folder.failed) {
      onExported?.();
    }
  });
}
