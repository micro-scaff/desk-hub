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

/**
 * 组合启用工具的托盘操作，临时隐藏宠物不修改漫游偏好。
 * @param showMain 显示主窗口并导航。
 * @param capture 启动截图。
 * @param quiet 设置宠物临时隐藏状态。
 * @returns 更新托盘菜单的方法。
 */
export function createTray(showMain: (page?: TPage) => void, capture: () => Promise<void>, quiet: (hide:boolean)=>void): (prefs: ISettings, hidden?:boolean) => void {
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

  let hidden = false;

  return (prefs: ISettings, next = hidden): void => {
    hidden = prefs.enabled.pets && next;
    hasShortcuts = prefs.enabled.screenshot || prefs.enabled.scroll || prefs.enabled["screen-recorder"] || prefs.enabled.pets;

    // macOS 没有工具快捷操作时，保留单击直接打开主窗口的行为。
    if (mac && !hasShortcuts) {
      tray.setContextMenu(null);

      return;
    }

    const menu = Menu.buildFromTemplate([
      {
        label: t("common:openDeskHub"),
        click: () => {
          showMain();
        }
      },
      ...(hasShortcuts ? [
        {
          type: "separator" as const
        }
      ] : []),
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
      ] : []),
      ...(prefs.enabled["screen-recorder"] ? [
        {
          label: t("tools:screen-recorder"),
          click: () => {
            showMain("screen-recorder");
          }
        }
      ] : []),
      ...(prefs.enabled.pets ? [
        {
          label: t("pets:openGarden"),
          click: () => {
            showMain("pets");
          }
        },
        {
          label: t(hidden ? "pets:resume" : "pets:silence"),
          click: () => {
            quiet(!hidden);
          }
        }
      ] : [])
    ]);

    tray.setContextMenu(menu);
  };
}
