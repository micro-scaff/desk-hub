/**
 * 处理庭院的全局频率，以及当前桌面浮层发来的受限照顾和互动记录。
 */
import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  WebContents
} from "electron";

import {
  readHome
} from "../../services/storage";
import {
  parseHome,
  isCareAction
} from "../../domain";
import frequencies from "../../interaction/memory/frequencies";
import recordMemory from "../../interaction/memory/recordMemory";
import type TMemoryEvent from "../../interaction/memory/TMemoryEvent";
import careStatus from "../../reminders/main/careStatus";
import kinds from "../../species/kinds";
import type {
  IPetHome,
  TPetKind,
  TCareAction,
  TPetAction
} from "../../types";

/**
 * 所有操作均由主进程读取最新档案，互动事件只能累加对应记录。
 * @param main 庭院主窗口。
 * @param desktop 获取当前桌面浮层。
 * @param enabled 是否启用了宠物工具。
 * @param save 保存档案并在成功后同步。
 * @param care 沿用庭院的照顾结算、奖励和广播流程。
 * @returns {void} 无返回值。
 */
export default function registerInteraction(
    main: BrowserWindow, desktop: () => BrowserWindow | undefined, enabled: () => boolean,
    save: (home: IPetHome, kind: TPetKind, action: TPetAction) => void,
    care: (kind: TPetKind, action: TCareAction) => void
): void {

  /**
   * 仅接受可见且仍有效的浮层窗口对已知物种发来的请求。
   * @param sender 发送方。
   * @param kind 当前桌宠标识。
   * @returns {void} 无返回值。
   */
  function checkDesktop(sender: WebContents, kind: TPetKind): void {
    const win = desktop();

    if (!enabled() || !win || win.isDestroyed() || !win.isVisible() || win.webContents !== sender || !kinds.includes(kind)) {
      throw new Error("请在桌面宠物上操作。");
    }
  }

  ipcMain.handle("pets:frequency", ({
    sender
  }, value: NonNullable<IPetHome["frequency"]>) => {
    if (!enabled() || main.isDestroyed() || sender !== main.webContents || !frequencies.includes(value)) {
      throw new Error("请在庭院设置互动频率。");
    }

    const home = parseHome(readHome(), Date.now());

    home.frequency = value;
    save(home, kinds[0], "frequency");
  });

  ipcMain.handle("pets:remember", ({
    sender
  }, kind: TPetKind, event: TMemoryEvent) => {
    checkDesktop(sender, kind);
    const now = Date.now();

    const home = parseHome(readHome(), now);

    recordMemory(home, kind, event, now);
    save(home, kind, "memory");
  });

  ipcMain.handle("pets:desktopCare", ({
    sender
  }, kind: TPetKind, action: TCareAction) => {
    checkDesktop(sender, kind);

    if (!isCareAction(action) || !careStatus.roaming(kind) || !careStatus.home?.[kind]?.interaction || careStatus.current(kind)) {
      throw new Error("当前宠物暂时无法照顾。");
    }

    care(kind, action);
  });
}
