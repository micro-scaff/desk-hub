import {
  ipcRenderer
} from "electron";

import type {
  IRect
} from "@/shared/utils/geometry";

/**
 * 提供滚动截图的启动、框选结果提交、采集控制和进度订阅通道。
 */
const scroll = {

  /**
   * 启动滚动截图的框选与连续采集流程。
   * @returns 拼接后的 PNG 数据，取消时返回 undefined。
   */
  scroll: (): Promise<Uint8Array | undefined> => {
    return ipcRenderer.invoke("capture:scroll");
  },

  /**
   * 向主进程提交当前屏幕的滚动采集范围。
   * @param box 以屏幕原图像素表示的选区。
   * @returns {void} 无返回值。
   */
  region: (box: IRect) => {
    ipcRenderer.send("capture:region", box);
  },

  /**
   * 请求完成并检查末帧，或立即取消当前滚动截图。
   * @param save 是否保留已经拼接的内容。
   * @returns {void} 无返回值。
   */
  stopScroll: (save: boolean) => {
    ipcRenderer.send("scroll:stop", save);
  },

  /**
   * 订阅拼接进度，监听就绪后通知主进程开始采集。
   * @param callback 接收滚动提示和对齐状态的回调。
   * @returns 移除进度监听的函数。
   */
  onProgress: (callback: (message: string) => void) => {
    const receive = (_event: Electron.IpcRendererEvent, message: string): void => {
      callback(message);
    };

    ipcRenderer.on("scroll:progress", receive);
    ipcRenderer.send("scroll:ready");

    return () => {
      ipcRenderer.off("scroll:progress", receive);
    };
  }
};

export default scroll;
