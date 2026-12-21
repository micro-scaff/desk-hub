/** 在主进程校验并串行保存养成操作，同步主界面和透明桌面窗口。 */
import {
  app,
  ipcMain
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  readData,
  writeData
} from "@/platform/storage";

import type {
  IPetHome,
  TPetAction,
  TPetKind
} from "../types";
import {
  carePet,
  parseHome
} from "../domain";
import createDesktop from "./createDesktop";
import type IPetWindowHost from "./IPetWindowHost";

interface IPetService {
  refresh: () => void;
  setEnabled: (enabled: boolean) => void;
  hideForCapture: (signal: AbortSignal) => boolean;
}

/**
 * 注册宠物专用消息通道，桌面层只读，养成操作仅由主窗口发起。
 * @param main 主窗口。
 * @param host 应用提供的窗口隔离配置和页面加载方法。
 * @returns 工具开关和屏幕采集期间的窗口控制接口。
 */
export function registerPets(main: BrowserWindow, host: IPetWindowHost): IPetService {
  let enabled = false;

  const desktop = createDesktop(main, host, onFailure);

  /**
   * 持久化成功后再通知页面，避免写入失败时显示未生效的状态。
   * @param home 操作后的完整档案。
   * @param kind 操作的宠物。
   * @param action 已生效的操作。
   * @returns {void} 无返回值。
   */
  function save(home: IPetHome, kind: TPetKind, action: TPetAction): void {
    writeData("pets", home);

    if (!home.cat.roaming && !home.dog.roaming) {
      desktop.close();
    }

    for (const win of [
      main,
      desktop.window
    ]) {
      if (!win || win.isDestroyed()) {
        continue;
      }

      try {
        win.webContents.send("pets:changed", home, kind, action);
      } catch (error) {

        // 热重载时接收页可能已销毁，重新挂载后会读取最新存档。已保存的操作不能重复执行。
        console.warn(error);
      }
    }
  }

  /**
   * 浮层异常退出时同步收起两个开关，允许从养成页重新打开。
   * @returns {void} 无返回值。
   */
  function onFailure(): void {
    try {
      const home = parseHome(readData("pets"), Date.now());

      const kind = home.cat.roaming ? "cat" : "dog";

      home.cat.roaming = false;
      home.dog.roaming = false;
      save(home, kind, "toggle");
    } catch (error) {
      console.error(error);
    }
  }

  /**
   * 按工具开关恢复或收起桌面层。存档格式异常时让养成页报告错误。
   * @param next 是否启用宠物工具。
   * @returns {void} 无返回值。
   */
  function setEnabled(next: boolean): void {
    if (next === enabled) {
      return;
    }

    enabled = next;

    if (!enabled) {
      desktop.close();

      return;
    }

    try {
      const home = parseHome(readData("pets"), Date.now());

      if (home.cat.roaming || home.dog.roaming) {
        desktop.open();
      }
    } catch (error) {
      console.error(error);
    }
  }

  ipcMain.handle("pets:read", ({
    sender
  }) => {
    if (!enabled || (sender !== main.webContents && sender !== desktop.window?.webContents)) {
      throw new Error("请从宠物页面查看档案。");
    }

    const saved = readData("pets");

    const home = parseHome(saved, Date.now());

    // 首次进入养成页时确定领养日期，安装或启动应用本身不产生记录。
    if (saved === null) {
      writeData("pets", home);
    }

    return home;
  });
  ipcMain.handle("pets:update", ({
    sender
  }, kind: TPetKind, action: TPetAction, name?: string) => {
    if (!enabled || sender !== main.webContents || (kind !== "cat" && kind !== "dog")) {
      throw new Error("请在主窗口选择要照顾的宠物。");
    }

    const now = Date.now();

    const home = parseHome(readData("pets"), now);

    home[kind] = carePet(home[kind], action, now, name);
    const opening = !desktop.window && (home.cat.roaming || home.dog.roaming);

    if (opening) {
      desktop.open();
    }

    try {
      save(home, kind, action);
    } catch (error) {
      if (opening) {
        desktop.close();
      }

      throw error;
    }

    return home;
  });
  app.once("before-quit", () => {
    setEnabled(false);
  });

  return {
    setEnabled,
    refresh: () => {
      if (!enabled) {
        return;
      }

      setEnabled(false);
      setEnabled(true);
    },
    hideForCapture: desktop.hideForCapture
  };
}
