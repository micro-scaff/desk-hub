/**
 * 在标注浮层与录制窗口之间转发一次手势的临时笔迹。
 */
import type {
  BrowserWindow
} from "electron";

import type {
  IMark
} from "../types";

/**
 * 临时笔迹不写入已提交列表，窗口异常退出时也要清除草稿。
 * @param overlay 本次绘制的窗口。
 * @param main 合成录制画面的主窗口。
 * @param active 当前窗口是否仍属于这次录制。
 * @returns {void} 无返回值。
 */
export default function relayDraft(overlay: BrowserWindow, main: BrowserWindow, active: () => boolean): void {

  /**
   * 只向仍在录制的主窗口转发数据。
   * @param mark 当前增量，未提供时清空草稿。
   * @returns {void} 无返回值。
   */
  function forward(mark?: IMark): void {
    if (active() && !main.isDestroyed()) {
      main.webContents.send("recorder:draft", mark);
    }
  }

  overlay.webContents.ipc.on("recorder:draft", (event, mark?: IMark) => {
    if (event.senderFrame === overlay.webContents.mainFrame) {
      forward(mark);
    }
  });
  overlay.once("closed", () => {
    forward();
  });
  overlay.webContents.once("render-process-gone", () => {
    forward();
  });
}
