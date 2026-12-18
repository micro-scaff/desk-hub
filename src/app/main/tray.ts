import {
  app,
  Menu,
  nativeImage,
  Tray
} from "electron";

import {
  join
} from "node:path";

import type {
  ISettings
} from "@/settings/schema";
import type {
  TPage
} from "@/shared/contracts/tools";

export function createTray(showMain: (page?: TPage) => void, capture: () => Promise<void>): (prefs: ISettings) => void {
  const mac = process.platform === "darwin";

  const root = app.isPackaged ? process.resourcesPath : join(app.getAppPath(), "resources");

  const icon = nativeImage.createFromPath(join(root, "tray.png")).resize({
    width: mac ? 18 : 24
  });

  // 使用模板图像，让菜单栏根据当前明暗模式自动着色。
  if (mac) {
    icon.setTemplateImage(true);
  }

  const tray = new Tray(icon);

  tray.setToolTip("DeskHub");

  if (!mac) {
    tray.on("click", () => {
      return showMain();
    });
  }

  return (prefs: ISettings): void => {

    // 托盘菜单只保留截图、滚动截图与设置三个入口，其余工具与杂项均不展示。
    const menu = Menu.buildFromTemplate([
      ...(prefs.enabled.screenshot ? [
        {
          label: "开始截图",
          click: () => {
            void capture();
          }
        }
      ] : []),
      ...(prefs.enabled.scroll ? [
        {
          label: "滚动截图",
          click: () => {
            return showMain("scroll");
          }
        }
      ] : []),
      {
        type: "separator"
      },
      {
        label: "设置",
        click: () => {
          return showMain("settings");
        }
      }
    ]);

    tray.setContextMenu(menu);
  };
}
