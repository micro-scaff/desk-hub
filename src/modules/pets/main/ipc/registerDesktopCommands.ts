/** 接收庭院导航、安静时段和桌面运行状态请求。 */
import {
  ipcMain
} from "electron";
import type {
  BrowserWindow
} from "electron";

import kinds from "../../species/kinds";
import careStatus from "../../reminders/main/careStatus";
import type {
  TPetKind
} from "../../types";
import type createDesktop from "../window/createDesktop";

interface ICommands {
  blocked: () => boolean;
  quiet: (enabled:boolean) => void;
  fail: () => void;
  stop: () => void;
}

/**
 * 区分用户主动收起、临时免打扰和显示故障，均不覆盖漫游偏好。
 * @param main 庭院窗口。
 * @param desktop 桌面窗口控制器。
 * @param openGarden 主动打开工具。
 * @param start 根据最新档案恢复宠物。
 * @param changed 通知托盘刷新临时隐藏状态。
 * @returns 窗口故障及免打扰状态管理。
 */
export default function registerDesktopCommands(
    main: BrowserWindow, desktop: ReturnType<typeof createDesktop>,
    openGarden: (() => void) | undefined, start: () => void, changed?: (quiet:boolean)=>void
): ICommands {
  let selected: TPetKind | undefined;

  let failed = false;

  let until = 0;

  let timer: ReturnType<typeof setTimeout> | undefined;

  const notify = (): void => {
    changed?.(Boolean(until));

    if (!main.isDestroyed()) {
      main.webContents.send("pets:status", {
        failed,
        until
      });
    }
  };

  ipcMain.handle("pets:garden", ({
    sender
  }, kind: TPetKind) => {
    if (sender !== desktop.window?.webContents || !kinds.includes(kind) || !careStatus.roaming(kind)) {
      return;
    }

    selected = kind;
    openGarden?.();
    notify();
  });
  ipcMain.handle("pets:status", ({
    sender
  }) => {
    if (sender !== main.webContents) {
      return;
    }

    const status = {
      selected,
      failed,
      until
    };

    selected = undefined;

    return status;
  });

  const resume = (): void => {
    until = 0;
    failed = false;
    start();
    notify();
  };

  const quiet = (hide: boolean): void => {
    clearTimeout(timer);

    if (hide) {
      until = Date.now() + 30 * 60_000;
      desktop.close();
      timer = setTimeout(resume, 30 * 60_000);
      notify();
    } else {
      resume();
    }
  };

  ipcMain.handle("pets:quiet", ({
    sender
  }, hide:boolean) => {
    if (sender === main.webContents && typeof hide === "boolean") {
      quiet(hide);
    }
  });

  return {
    quiet,
    blocked: () => {
      return failed || Boolean(until);
    },
    fail: () => {
      failed = true;
      notify();
    },
    stop: () => {
      clearTimeout(timer);
      until = 0;
      failed = false;
      selected = undefined;
    }
  };
}
