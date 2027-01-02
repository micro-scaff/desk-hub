/**
 * 组合主进程服务并协调工具开关、桌面窗口和跨模块操作。
 */
import {
  app
} from "electron";

import prepareLanguage from "@/i18/main";
import registerHomePresentation from "@/app/onboarding/main";
import registerCalendar from "@/modules/calendar/main";
import {
  registerPets
} from "@/modules/pets/main";
import type {
  TPage
} from "@/shared/contracts/tools";
import registerMarkdown from "@/shared/markdown/main";

import "../petLanguage";
import createAgenda from "./createAgenda";
import showCaptureError from "./showCaptureError";
import registerCaptureTools from "./registerCaptureTools";
import registerRecording from "./registerRecording";
import registerProductivity from "./registerProductivity";
import registerLoginItem from "./loginItem";
import registerReset from "./reset/registerReset";
import startAfterReset from "./reset/startAfterReset";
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
import localizeMacMenu from "./windows/localizeMacMenu";
import {
  registerVision
} from "./vision";
import {
  createMainWindow,
  createNavigation,
  webPreferences,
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
    const updateMenu = localizeMacMenu(showMain, capture);

    let pets: ReturnType<typeof registerPets> | undefined;

    const updateTray = createTray(showMain, () => {
      return capture(true);
    }, hide => {
      pets?.quiet(hide);
    });

    let updateCapture: ((enabled: boolean) => void) | undefined;

    const agenda = createAgenda(showMain, () => {
      return pets?.window();
    });

    let setAutoCheck: ReturnType<typeof registerUpdater> | undefined;

    const settings = registerSettings(
        capture,
        prefs => {
          agenda.setEnabled(prefs.enabled);
          pets?.setEnabled(prefs.enabled.pets);
          updateCapture?.(prefs.enabled.screenshot || prefs.enabled.scroll);
          updateTray(prefs);
          updateMenu(prefs);
          setAutoCheck?.(prefs.autoCheckUpdates);
        },
        (key, value) => {
          if (key !== "tasks" && key !== "calendar") {
            return;
          }

          agenda.update(key, value);
          pets?.recordUse();
        }
    );

    main = createMainWindow(() => {
      return settings.getSettings().closeToTray;
    });
    main.webContents.ipc.handle("settings:favorites", settings.saveFavorites);
    registerReset(main);
    const presenting = registerHomePresentation(main, import.meta.env.DEV);

    setAutoCheck = registerUpdater(main, settings.getSettings().autoCheckUpdates);
    registerCalendar(main);
    registerRecording(main);
    navigate = createNavigation(main.webContents);
    registerLoginItem(main, showMain, () => {
      return pets?.interacting() ?? false;
    });
    pets = registerPets(main, {
      webPreferences,
      loadWindow,
      onQuiet: quiet => {
        updateTray(settings.getSettings(), quiet);
      },
      openGarden: () => {
        showMain("pets");
      }
    });
    agenda.start(main, pets.care);
    pets.setEnabled(settings.getSettings().enabled.pets);
    const notes = registerProductivity(main, pets.recordUse);

    registerMarkdown(main, notes.isNoteWindow);
    registerTransfer(main, {
      ...settings,
      isNoteOpen: notes.isNoteOpen,
      updateTasks: agenda.updateTasks,
      refreshAgenda: agenda.reload,
      refreshPets: pets.refresh
    });
    registerVision(id => {
      const {
        enabled
      } = settings.getSettings();

      return enabled[id] || (id === "ocr" && enabled.pdf);
    });
    const captureService = registerCaptureTools(main, {
      prepareForCapture: pets.prepareForCapture,
      getPetWindow: pets.window,
      onCaptured: pets.recordUse,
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

    /**
     * 从全局热键、托盘或菜单触发截图，保留诊断时钟的入口时间。
     * @param fromTray 是否由托盘触发。
     * @returns 本轮截图结束的信号。
     */
    async function capture(fromTray = false): Promise<void> {
      if (!settings.getSettings().enabled.screenshot || presenting()) {
        return;
      }

      try {
        await captureService.start(fromTray, process.env.DESKHUB_CAPTURE_TIMING === "1" ? performance.now() : undefined);
      } catch (error) {
        await showCaptureError(error);
      }
    }

    loadWindow(main);
  }

  void startAfterReset(app.whenReady().then(prepareLanguage), start);
}

if (app.requestSingleInstanceLock()) {
  initializeApp();
} else {
  app.quit();
}
