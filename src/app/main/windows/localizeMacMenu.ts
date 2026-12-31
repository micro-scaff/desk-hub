import {
  Menu
} from "electron";

import type {
  ISettings
} from "@/settings/schema";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";
import t from "@/i18";

/**
 * 创建随系统语言和工具启用状态更新的 macOS 应用菜单。
 * @param showMain 打开指定工具。
 * @param capture 立即开始截图。
 * @returns 根据应用设置刷新菜单的函数。
 */
export default function localizeMacMenu(showMain: (page: TPage) => void, capture: () => Promise<void>): (prefs: ISettings) => void {
  if (process.platform !== "darwin") {
    return () => {
      return undefined;
    };
  }

  const tools: TToolId[] = [
    "screenshot",
    "scroll",
    "screen-recorder",
    "ocr",
    "tasks",
    "calendar",
    "notes"
  ];

  function refresh(prefs: ISettings): void {
    const shortcuts: Electron.MenuItemConstructorOptions[] = tools.filter(id => {
      return prefs.enabled[id];
    }).map(id => {
      return {
        label: t(`tools:${id}`),
        click: () => {
          return showMain(id);
        }
      };
    });

    if (prefs.enabled.screenshot) {
      shortcuts.unshift({
        label: t("common:startScreenshot"),
        click: () => {
          void capture();
        }
      });
    }

    // 关闭窗口及系统编辑操作通过隐藏菜单项保留原有快捷键。
    const actions: Electron.MenuItemConstructorOptions["role"][] = [
      "close",
      "undo",
      "redo",
      "cut",
      "copy",
      "paste",
      "pasteAndMatchStyle",
      "selectAll"
    ];

    const hiddenActions = actions.map(role => {
      return {
        role,
        visible: false,
        acceleratorWorksWhenHidden: true
      };
    });

    const menu = Menu.buildFromTemplate([
      {
        role: "appMenu",
        submenu: [
          {
            role: "quit",
            label: t("menu:quit")
          },
          ...hiddenActions
        ]
      },
      {

        label: t("menu:tools"),
        visible: shortcuts.length > 0,
        submenu: shortcuts
      }
    ]);

    Menu.setApplicationMenu(menu);
  }

  return refresh;
}
