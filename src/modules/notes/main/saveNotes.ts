/** 在存档成功后通知便签列表，隔离主窗口重载时的通知失败。 */
import type {
  BrowserWindow
} from "electron";

import {
  writeData
} from "@/platform/storage";

import type {
  INote
} from "../types";

/**
 * 同步写入便签快照。磁盘错误须交给编辑窗口处理，已保存的内容无需重复提交。
 * @param main 接收列表变更的主窗口。
 * @param items 最新的完整便签记录。
 * @returns {void} 无返回值。
 */
export default function saveNotes(main: BrowserWindow, items: INote[]): void {
  writeData("notes", items);

  if (!main.isDestroyed()) {
    try {
      main.webContents.send("notes:changed", items);
    } catch (error) {
      console.warn("便签已保存，主窗口未收到更新", error);
    }
  }
}
