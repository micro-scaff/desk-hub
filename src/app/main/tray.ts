import {
  app,
  Menu,
  nativeImage,
  Tray
} from "electron";

import {
  join
} from "node:path";

import t from "@/i18";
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

  let hasShortcuts = false;

  tray.on("click", () => {
    if (!mac || !hasShortcuts) {
      return showMain();
    }
  });

  return (prefs: ISettings): void => {

    // 托盘菜单只保留已启用的截图和滚动截图入口。
    const menu = Menu.buildFromTemplate([
      ...(prefs.enabled.screenshot ? [
        {
          label: t("common:startScreenshot"),
          click: () => {
            void capture();
          }
        }
      ] : []),
      ...(prefs.enabled.scroll ? [
        {
          label: t("common:scrollingScreenshot"),
          click: () => {
            return showMain("scroll");
          }
        }
      ] : [])
    ]);

    // 两项工具均停用时，直接点击图标重新打开主窗口。
    hasShortcuts = menu.items.length > 0;
    tray.setContextMenu(hasShortcuts ? menu : null);
  };
}
