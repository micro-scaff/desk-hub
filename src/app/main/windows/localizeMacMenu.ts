import {
  app,
  Menu
} from "electron";

import type {
  ISettings
} from "@/settings/schema";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

import macMenuLabels from "./macMenuLabels";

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

  const language = app.getPreferredSystemLanguages?.()[0] ?? app.getLocale();

  const traditional = (/(?:Hant|TW|HK|MO)(?:-|$)/i).test(language) ? 1 : 0;

  const tools: [TToolId, string][] = [
    [
      "screenshot",
      "Screen Capture"
    ],
    [
      "scroll",
      "Scrolling Screenshot"
    ],
    [
      "ocr",
      "Image to Text"
    ],
    [
      "tasks",
      "Tasks"
    ],
    [
      "calendar",
      "Calendar"
    ],
    [
      "notes",
      "Sticky Notes"
    ]
  ];

  function refresh(prefs: ISettings): void {
    const shortcuts: Electron.MenuItemConstructorOptions[] = tools.filter(([
      id
    ]) => {
      return prefs.enabled[id];
    }).map(([
      id,
      label
    ]) => {
      return {
        label,
        click: () => {
          return showMain(id);
        }
      };
    });

    if (prefs.enabled.screenshot) {
      shortcuts.unshift({
        label: "Start Screenshot",
        click: () => {
          void capture();
        }
      });
    }

    // 系统编辑操作保留在隐藏菜单项中，继续支持文本及截图编辑器的快捷键。
    const editing: Electron.MenuItemConstructorOptions["role"][] = [
      "undo",
      "redo",
      "cut",
      "copy",
      "paste",
      "pasteAndMatchStyle",
      "selectAll"
    ];

    const hiddenEditing = editing.map(role => {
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
            role: "quit"
          },
          ...hiddenEditing
        ]
      },
      {
        role: "fileMenu"
      },
      {

        label: "Tools",
        visible: shortcuts.length > 0,
        submenu: shortcuts
      }
    ]);

    function translate(items: Electron.MenuItem[]): void {
      for (const item of items) {
        const label = macMenuLabels[item.role?.toLowerCase() ?? item.label];

        if (label) {
          item.label = label[traditional];
        }

        if (item.submenu) {
          translate(item.submenu.items);
        }
      }
    }

    if ((/^zh(?:-|$)/i).test(language)) {
      translate(menu.items);
    }

    Menu.setApplicationMenu(menu);
  }

  return refresh;
}
