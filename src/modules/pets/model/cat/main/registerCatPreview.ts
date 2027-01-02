/** 将奶糖的既有试放通道接入庭院和桌面共用的临时阶段会话。 */
import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  IpcMainEvent,
  IpcMainInvokeEvent,
  WebContents
} from "electron";

import type IAvatarProps from "../../../types/avatar/IAvatarProps";

type TStage = IAvatarProps["stage"] | null;

/**
 * 沿用奶糖的消息名称和参数，由统一会话验证请求来源、切换物种及清理预览。
 * @param main 主窗口。
 * @param select 处理庭院发来的临时阶段。
 * @param sync 处理桌面浮层的首次同步。
 * @returns 将试放阶段推送到奶糖桌面实例的函数。
 */
export default function registerCatPreview(
    main: BrowserWindow, select: (event: IpcMainEvent, kind: "cat", stage: TStage) => void,
    sync: (event: IpcMainInvokeEvent, kind: "cat") => void
): (layer: WebContents, stage: TStage) => void {
  main.webContents.ipc.on("pets:previewCat", (event, stage: TStage) => {
    select(event, "cat", stage);
  });
  ipcMain.handle("pets:syncCatPreview", event => {
    sync(event, "cat");
  });

  return (layer, stage) => {
    layer.send("pets:catPreview", stage);
  };
}
