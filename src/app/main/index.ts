/** 组合主进程服务并协调工具开关、桌面窗口和跨模块操作。 */
import {
  app,
  dialog
} from "electron";

import {
  registerNotes
} from "@/modules/notes/main";
import registerOffice from "@/modules/office/main";
import {
  registerPets
} from "@/modules/pets/main";
import {
  registerCapture
} from "@/modules/screenshot/main";
import hideForSave from "@/modules/screenshot/main/output/hideForSave";
import outputDirectory from "@/modules/screenshot/main/output/outputDirectory";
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
import registerMarkdown from "@/shared/markdown/main";

import registerLoginItem from "./loginItem";
import {
  registerSettings
} from "./settings";
import {
  registerTransfer
} from "./transfer";
import {
  createTray
} from "./tray";
import registerUpdater from "./updater";
import {
  registerVision
} from "./vision";
import {
  createMainWindow,
  createNavigation,
  createPin,
  createScrollBar,
  createNote,
  createPet,
  createOverlay,
  loadWindow
} from "./windows";

function initializeApp(): void {
  let main: Electron.BrowserWindow;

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

    let pets: ReturnType<typeof registerPets> | undefined;

    let tasksEnabled = false;

    const updateTasks = registerReminders(
        () => {
          return showMain("tasks");
        },
        () => {
          return tasksEnabled;
        }
    );

    const settings = registerSettings(
        capture,
        prefs => {
          tasksEnabled = prefs.enabled.tasks;
          pets?.setEnabled(prefs.enabled.pets);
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
      return settings.getSettings().closeToTray;
    });
    main.webContents.ipc.handle("settings:favorites", settings.saveFavorites);

    registerUpdater(main);
    registerOffice(main);
    navigate = createNavigation(main.webContents);
    registerLoginItem(main, showMain);
    pets = registerPets(main, createPet);
    pets.setEnabled(settings.getSettings().enabled.pets);
    registerImageIo(hideForSave, outputDirectory.ensure);
    registerFileExport(outputDirectory.ensure);
    registerRename();
    const notes = registerNotes({
      main,
      create: createNote
    });

    registerMarkdown(main, notes.isNoteWindow);
    registerTransfer(main, {
      ...settings,
      isNoteOpen: notes.isNoteOpen,
      updateTasks,
      refreshPets: pets.refresh
    });
    registerVision(id => {
      const {
        enabled
      } = settings.getSettings();

      return enabled[id] || (id === "ocr" && (enabled["pdf-text"] || enabled["pdf-word"] || enabled["pdf-excel"]));
    });
    const captureService = registerCapture({
      hideForCapture: pets.hideForCapture,
      createPin,
      createOverlay,
      createScrollBar,
      getMainWindow: () => {
        return main;
      },
      canExtract: () => {
        return settings.getSettings().enabled.ocr;
      },
      onExtractText: showMain
    });

    main.once("ready-to-show", () => {
      const {
        enabled
      } = settings.getSettings();

      updateCapture = captureService.setEnabled;
      updateCapture(enabled.screenshot || enabled.scroll);
    });

    async function capture(fromTray = false): Promise<void> {
      if (!settings.getSettings().enabled.screenshot) {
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

  void app.whenReady().then(start);
}

if (app.requestSingleInstanceLock()) {
  initializeApp();
} else {
  app.quit();
}
