import {
  app,
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  registerNotes
} from "@/modules/notes/main";
import {
  registerCapture
} from "@/modules/screenshot/main";
import {
  registerReminders
} from "@/modules/tasks/main";
import {
  registerRename
} from "@/modules/rename/main";
import {
  registerFileExport
} from "@/platform/files";
import {
  registerImageIo
} from "@/platform/images";
import type {
  TPage
} from "@/shared/contracts/tools";

import {
  registerSettings
} from "./settings";
import {
  createTray
} from "./tray";
import {
  registerVision
} from "./vision";
import {
  createMainWindow,
  createNavigation,
  createPin,
  createScrollBar,
  createNote,
  createOverlay,
  loadWindow
} from "./windows";

function initializeApp(): void {
  let main: BrowserWindow;

  let navigate: ReturnType<typeof createNavigation>;

  function showMain(target?: TPage | Uint8Array): void {
    if (!main || main.isDestroyed()) {
      return;
    }

    if (main.isMinimized()) {
      main.restore();
    }

    main.show();
    main.focus();

    if (target) {
      navigate(target);
    }
  }

  function start(): void {
    const updateTray = createTray(showMain, () => {
      return capture(true);
    });

    let updateCapture: ((enabled: boolean) => void) | undefined;

    let tasksEnabled = false;

    const updateTasks = registerReminders(
        () => {
          return showMain("tasks");
        },
        () => {
          return tasksEnabled;
        }
    );

    const getSettings = registerSettings(
        capture,
        prefs => {
          tasksEnabled = prefs.enabled.tasks;
          updateCapture?.(prefs.enabled.screenshot || prefs.enabled.scroll);
          updateTray(prefs);
        },
        (key, value) => {
          if (key === "tasks") {
            updateTasks(value);
          }
        }
    );

    main = createMainWindow(() => {
      return getSettings().closeToTray;
    });
    navigate = createNavigation(main.webContents);

    registerImageIo();
    registerFileExport();
    registerRename();
    registerNotes({
      main,
      create: createNote
    });
    registerVision(id => {
      const {
        enabled
      } = getSettings();

      return enabled[id] || (id === "ocr" && (enabled["pdf-text"] || enabled["pdf-word"] || enabled["pdf-excel"]));
    });
    const captureService = registerCapture({
      createPin,
      createOverlay,
      createScrollBar,
      getMainWindow: () => {
        return main;
      },
      canExtract: () => {
        return getSettings().enabled.ocr;
      },

      // 由主窗口接收截图并切换到文字识别页，截图模块无需直接依赖识别模块。
      onExtractText: showMain
    });

    main.once("ready-to-show", () => {
      showMain();
      const {
        enabled
      } = getSettings();

      updateCapture = captureService.setEnabled;
      updateCapture(enabled.screenshot || enabled.scroll);
    });

    async function capture(fromTray = false): Promise<void> {
      if (!getSettings().enabled.screenshot) {
        return;
      }

      try {
        await captureService.start(fromTray);
      } catch (error) {
        await dialog.showMessageBox({
          type: "warning",
          title: "截图失败",
          message: error instanceof Error ? error.message : "请检查屏幕录制权限后重试。"
        });
      }
    }

    loadWindow(main);
  }

  app.on("second-instance", () => {
    return showMain();
  });
  app.on("activate", () => {
    return showMain();
  });
  void app.whenReady().then(start);
}

if (app.requestSingleInstanceLock()) {
  initializeApp();
} else {
  app.quit();
}
