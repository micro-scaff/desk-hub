/**
 * 在主进程校验并串行保存养成操作，同步主界面和透明桌面窗口。
 */
import {
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  readData,
  writeData
} from "@/platform/storage";
import kinds from "@/modules/pets/species/kinds";

import type {
  IPetHome,
  IPetReaction,
  TPetAction,
  TPetKind
} from "../types";
import {
  hasRoaming,
  parseHome
} from "../domain";
import {
  createUsageRecorder
} from "../growth";
import markCare from "../reminders/markCare";
import registerCatPreview from "../model/cat/main/registerCatPreview";
import registerHome from "./registerHome";
import registerDesktopCommands from "./registerDesktopCommands";
import createDesktop from "./createDesktop";
import type IPetWindowHost from "./IPetWindowHost";

interface IPetService {
  care: ReturnType<typeof registerHome>;
  recordUse: () => void;
  quiet: (hide:boolean)=>void;
  window: () => BrowserWindow | undefined;
  interacting: () => boolean;
  refresh: () => void;
  setEnabled: (enabled: boolean) => void;
  prepareForCapture: ReturnType<typeof createDesktop>["prepareForCapture"];
}

/**
 * 注册宠物专用消息通道，庭院和经令牌校验的气泡共用照顾入口。
 * @param main 主窗口。
 * @param host 应用提供的窗口隔离配置和页面加载方法。
 * @returns 工具开关和屏幕采集期间的窗口控制接口。
 */
export function registerPets(main: BrowserWindow, host: IPetWindowHost): IPetService {
  let enabled = false;

  let commands: ReturnType<typeof registerDesktopCommands>;

  const desktop = createDesktop(main, host, () => {
    commands.fail();
  });

  commands = registerDesktopCommands(main, desktop, host.openGarden, start, host.onQuiet);

  const active = (): boolean => {
    return enabled;
  };

  const current = (): BrowserWindow | undefined => {
    return desktop.window;
  };

  /**
   * 持久化成功后再通知页面，避免写入失败时显示未生效的状态。
   * @param home 操作后的完整档案。
   * @param kind 操作的宠物。
   * @param action 已生效的操作。
   * @param reaction 随存档变化同步的临时照顾反馈。
   * @returns {void} 无返回值。
   */
  function save(home: IPetHome, kind: TPetKind, action: TPetAction, reaction?: IPetReaction): void {
    const roaming = hasRoaming(home);

    const opening = !desktop.window && !commands.blocked() && roaming;

    if (opening) {
      desktop.open();
    }

    try {
      writeData("pets", home);
    } catch (error) {
      if (opening) {
        desktop.close();
      }

      throw error;
    }

    markCare(home, reaction);

    if (!roaming) {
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
        win.webContents.send("pets:changed", home, kind, action, reaction);
      } catch (error) {

        // 热重载时接收页可能已销毁，重新挂载后会读取最新存档。已保存的操作不能重复执行。
        console.warn(error);
      }
    }
  }

  /**
   * 恢复桌面时重新读取用户的选择。
   * @returns {void} 无返回值。
   */
  function start(): void {
    if (!enabled || commands.blocked()) {
      return;
    }

    try {
      const home = parseHome(readData("pets"), Date.now());

      markCare(home);

      if (hasRoaming(home)) {
        desktop.open();
      }
    } catch (error) {
      console.error(error);
      commands.fail();
    }
  }

  const clearPreview = registerCatPreview(main, current, active);

  /**
   * 根据工具开关恢复桌宠或结束预览并关闭浮层。
   * @param next 宠物工具是否启用。
   * @returns {void} 无返回值。
   */
  const setEnabled = (next: boolean): void => {
    if (next === enabled) {
      return;
    }

    enabled = next;

    if (enabled) {
      start();
    } else {
      clearPreview();
      commands.stop();
      desktop.close();
    }
  };

  const care = registerHome(main, current, active, save);

  app.once("before-quit", () => {
    setEnabled(false);
  });

  return {
    setEnabled,
    care,
    quiet: commands.quiet,
    window: current,
    interacting: desktop.interacting,
    recordUse: createUsageRecorder(active, home => {

      // 共享进度没有单独的归属，沿用旧版广播协议中的首个物种。
      save(home, kinds[0], "usage");
    }),
    refresh: () => {
      if (!enabled) {
        return;
      }

      desktop.close();
      start();
    },
    prepareForCapture: desktop.prepareForCapture
  };
}
