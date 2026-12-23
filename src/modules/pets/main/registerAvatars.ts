import {
  ipcMain
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  dirname
} from "node:path";

import {
  pathFor
} from "@/platform/storage";

import prepareSelection from "./prepareSelection";
import createImages from "../image/main";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import type {
  TPetKind
} from "../types";

/**
 * 主窗负责草稿和保存，透明浮层只能按受管标识读图。
 * @param main 主窗口。
 * @param desktop 获取当前浮层。
 * @param enabled 当前工具是否启用。
 * @param apply 资源准备完成后合并到最新档案。
 * @returns {void} 无返回值。
 */
export default function registerAvatars(
    main: BrowserWindow, desktop: () => BrowserWindow | undefined,
    enabled: () => boolean, apply: (kind: TPetKind, avatar: IAvatarSelection) => void
): void {
  const images = createImages(() => {
    return dirname(pathFor("pets"));
  });

  const owner = main.webContents;

  owner.on("did-start-loading", () => {
    images.clear();
  });
  ipcMain.handle("pets:stage", ({
    sender
  }, bytes: Uint8Array) => {
    if (sender !== owner || !enabled()) {
      throw new Error("请从庭院导入图片");
    }

    return images.stage(bytes);
  });
  ipcMain.handle("pets:discard", ({
    sender
  }, id?: string) => {
    if (sender === owner) {
      images.clear(id);
    }
  });
  ipcMain.handle("pets:image", ({
    sender
  }, id: string, still: boolean) => {
    if (!enabled() || (sender !== owner && sender !== desktop()?.webContents)) {
      throw new Error("图片不可用");
    }

    return images.read(id, still);
  });
  ipcMain.handle("pets:avatar", async ({
    sender
  }, kind: TPetKind, avatar: IAvatarSelection) => {
    if (!enabled() || sender !== owner || (kind !== "cat" && kind !== "dog")) {
      throw new Error("形象配置无效");
    }

    const prepared = await prepareSelection(avatar, {
      image: images.commit
    });

    if (enabled() && !main.isDestroyed() && sender === owner) {
      apply(kind, prepared);
    } else {
      throw new Error("工具已停用");
    }
  });
}
