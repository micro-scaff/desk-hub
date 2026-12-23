import {
  app,
  ipcMain
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  join
} from "node:path";

import {
  valid as validModel
} from "../avatars/model3d/main";
import {
  valid as validCartoon
} from "../avatars/procedural2d/main";
import createImages from "../avatars/image/main";
import type IAvatarSelection from "../avatars/contracts/IAvatarSelection";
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
    return join(app.getPath("userData"), "resources", "pets");
  });

  main.webContents.on("did-start-loading", () => {
    images.clear();
  });
  ipcMain.handle("pets:stage", ({
    sender
  }, bytes: Uint8Array) => {
    if (sender !== main.webContents || !enabled()) {
      throw new Error("请从庭院导入图片");
    }

    return images.stage(bytes);
  });
  ipcMain.handle("pets:discard", ({
    sender
  }, id?: string) => {
    if (sender === main.webContents) {
      images.clear(id);
    }
  });
  ipcMain.handle("pets:image", ({
    sender
  }, id: string, still: boolean) => {
    if (!enabled() || (sender !== main.webContents && sender !== desktop()?.webContents)) {
      throw new Error("图片不可用");
    }

    return images.read(id, still);
  });
  ipcMain.handle("pets:avatar", async ({
    sender
  }, kind: TPetKind, avatar: IAvatarSelection) => {
    if (!enabled() || sender !== main.webContents || (kind !== "cat" && kind !== "dog")
      || !avatar || ![
      "image",
      "procedural2d",
      "model3d"
    ].includes(avatar.active)
      || avatar.configs?.[avatar.active]?.version !== 1 || JSON.stringify(avatar).length > 65_536) {
      throw new Error("形象配置无效");
    }

    const parameters = avatar.configs[avatar.active]?.parameters;

    if ((avatar.active === "model3d" && !validModel(parameters))
      || (avatar.active === "procedural2d" && !validCartoon(parameters))) {
      throw new Error("外观参数无效");
    }

    if (avatar.configs.image?.version === 1) {
      await images.commit(avatar.configs.image.parameters);
    }

    if (enabled() && !main.isDestroyed() && sender === main.webContents) {
      apply(kind, avatar);
    } else {
      throw new Error("工具已停用");
    }
  });
}
