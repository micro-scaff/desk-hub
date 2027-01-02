/** 在庭院与桌面之间同步一个临时阶段，切换物种时只撤回上一只宠物的试放。 */
import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  IpcMainEvent,
  IpcMainInvokeEvent
} from "electron";

import onDocumentNavigation from "../../platform/windows/onDocumentNavigation";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import registerCatPreview from "../../model/cat/main/registerCatPreview";
import kinds from "../../species/kinds";
import type TPetKind from "../../types/pet/TPetKind";

type TStage = IAvatarProps["stage"];

interface IPreview {
  kind: TPetKind;
  stage: TStage;
}

/**
 * 仅主窗口的顶层文档可发起或结束试放，桌面窗口可重取本物种的临时阶段。
 * @param main 显示庭院的主窗口。
 * @param desktop 获取当前浮层，不创建窗口。
 * @param enabled 查询宠物工具是否启用。
 * @returns 停用工具时撤回临时试放的方法。
 */
export default function registerStagePreview(main: BrowserWindow, desktop: () => BrowserWindow | undefined, enabled: () => boolean): () => void {
  const contents = main.webContents;

  let preview: IPreview | undefined;

  const publishCat = registerCatPreview(main, select, sync);

  /**
   * 初始值与后续更新都由同一方向推送，避免异步返回覆盖较新的选择。
   * @param kind 接收消息的宠物。
   * @param stage 试放年龄，null 表示恢复档案年龄。
   * @returns {void} 无返回值。
   */
  function publish(kind: TPetKind, stage: TStage | null): void {
    const win = desktop();

    if (!win || win.isDestroyed()) {
      return;
    }

    try {
      if (kind === "cat") {
        publishCat(win.webContents, stage);
      } else {
        win.webContents.send("pets:stagePreview", kind, stage);
      }
    } catch (error) {

      // 浮层热重载后会重新订阅，保留当前试放值。
      console.warn(error);
    }
  }

  /**
   * 庭院退出或切换宠物时让上一只宠物恢复档案年龄。
   * @returns {void} 无返回值。
   */
  function clear(): void {
    if (!preview) {
      return;
    }

    publish(preview.kind, null);
    preview = undefined;
  }

  /**
   * 拒绝伪造窗口、子框架、未知物种和无效年龄，旧组件的迟到清理不影响新宠物。
   * @param event 主进程收到的庭院消息。
   * @param kind 试放目标。
   * @param stage 要显示的年龄，null 表示结束。
   * @returns {void} 无返回值。
   */
  function select(event: IpcMainEvent, kind: TPetKind, stage: TStage | null): void {
    if (!enabled() || main.isDestroyed() || event.sender !== contents || event.senderFrame !== contents.mainFrame || !kinds.includes(kind)) {
      return;
    }

    if (stage === null) {
      if (preview?.kind === kind) {
        clear();
      }

      return;
    }

    if ((stage !== 0 && stage !== 1 && stage !== 2) || (preview?.kind === kind && preview.stage === stage)) {
      return;
    }

    if (preview?.kind !== kind) {
      clear();
    }

    preview = {
      kind,
      stage
    };
    publish(kind, stage);
  }

  /**
   * 桌宠新建或重载时，只为当前浮层同步所订阅的物种。
   * @param event 桌面窗口的订阅请求。
   * @param kind 当前挂载的物种。
   * @returns {void} 无返回值。
   */
  function sync(event: IpcMainInvokeEvent, kind: TPetKind): void {
    const layer = desktop()?.webContents;

    if (enabled() && layer && event.sender === layer && event.senderFrame === layer.mainFrame && kinds.includes(kind)) {
      publish(kind, preview?.kind === kind ? preview.stage : null);
    }
  }

  contents.ipc.on("pets:previewStage", select);
  ipcMain.handle("pets:syncStagePreview", sync);
  onDocumentNavigation(contents, clear);
  contents.on("render-process-gone", clear);
  contents.once("destroyed", clear);

  return clear;
}
