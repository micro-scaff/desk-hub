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

export default function registerOutput(main: BrowserWindow): void {
  const {
    ipc
  } = main.webContents;

  const folders = new Map<string, string>();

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

    return true;
  });

  ipc.handle("office:begin-folder", async () => {
    const {
      canceled, filePaths
    } = await dialog.showOpenDialog(main, {
      title: "选择保存文件夹",
      properties: [
        "openDirectory",
        "createDirectory"
      ]
    });

    if (canceled || !filePaths[0]) {
      return null;
    }

    const token = randomUUID();

    folders.set(token, filePaths[0]);

    return token;
  });
  ipc.handle("office:write", async (_event, token: string, name: string, bytes: Uint8Array) => {
    const folder = folders.get(token);

    if (!folder) {
      throw new Error("导出已结束，请重新选择文件夹。");
    }

    await saveOutput(folder, name, bytes);
  });
  ipc.handle("office:end-folder", (_event, token: string) => {
    folders.delete(token);
  });
}
