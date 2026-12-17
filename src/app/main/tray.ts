import {
  app,
  Menu,
  nativeImage,
  Tray
} from "electron";

import {
  join
} from "node:path";

import pinTray from "@/modules/screenshot/main/pin/pinTray";
import type {
  ISettings
} from "@/settings/schema";
import {
  toolGroups,
  toolNames
} from "@/shared/contracts/tools";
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
    const menu = Menu.buildFromTemplate([
      {
        label: "打开 DeskHub",
        click: () => {
          return showMain();
        }
      },
      {
        type: "separator"
      },

      ...(prefs.enabled.screenshot || prefs.enabled.scroll ? [
        {
          label: "从剪贴板贴图",
          click: () => {
            void pinTray.run();
          }
        }
      ] : []),
      {
        label: "显示全部贴图",
        click: () => {
          pinTray.restore?.();
        }
      },
      ...toolGroups.map(({
        label, ids
      }) => {
        const submenu = ids.filter(id => {
          return prefs.enabled[id];
        }).map(id => {
          return {
            label: id === "screenshot" ? "开始截图" : toolNames[id],
            click: () => {
              return id === "screenshot" ? void capture() : showMain(id);
            }
          };
        });

        return {
          label,
          submenu
        };
      }).filter(group => {
        return group.submenu.length > 0;
      }),
      {
        type: "separator"
      },
      {
        label: "设置",
        click: () => {
          return showMain("settings");
        }
      },
      {
        label: "退出 DeskHub",
        click: () => {
          return app.quit();
        }
      }
    ]);

    tray.setContextMenu(menu);
  };
}
