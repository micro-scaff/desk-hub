/**
 * 在隔离的预加载环境桥接截图操作，首帧与窗口提示独立交付。
 */
import {
  ipcRenderer
} from "electron";

import type {
  IRect
} from "@/shared/utils/geometry";
import type IWindowHints from "@/shared/contracts/capture/IWindowHints";

import type ICaptureOptions from "./types/ICaptureOptions";
import type IFrameImage from "./types/IFrameImage";
import imageSource from "./imageSource";
import bitmapCanvas from "./bitmapCanvas";

interface ICaptureFrame extends IWindowHints {
  pendingHints?: Promise<IWindowHints>;
  source: string;
  decoded?: HTMLCanvasElement;
  canExtract: boolean;
  scrolling: boolean;
  initial?: IRect;
}

/**
 * 截图浮层通过专用通道获取图像并回传结果，取消时不携带图像数据。
 */
export const capture = {

  /**
   * 从主窗口启动一次普通截图。
   * @param options 本次截图的延时和选区设置。
   * @returns 提交的 PNG 数据，未交付成图时返回 undefined。
   */
  start: (options?: ICaptureOptions): Promise<Uint8Array | undefined> => {
    return ipcRenderer.invoke("capture:start", options);
  },

  /**
   * 取消仍在倒计时的截图请求。
   * @returns {void} 无返回值。
   */
  abortDelay: () => {
    ipcRenderer.send("capture:abort-delay");
  },

  /**
   * 订阅延时截图剩余时间。
   * @param callback 接收剩余秒数的回调，零表示倒计时结束。
   * @returns 解除倒计时监听的函数。
   */
  onCountdown: (callback: (seconds: number) => void) => {
    const receive = (_event: Electron.IpcRendererEvent, seconds: number): void => {
      callback(seconds);
    };

    ipcRenderer.on("capture:countdown", receive);

    return () => {
      ipcRenderer.off("capture:countdown", receive);
    };
  },

  /**
   * 将当前屏幕登记为最近一次产生选区的屏幕。
   * @returns {void} 无返回值。
   */
  selected: () => {
    ipcRenderer.send("capture:selected");
  },

  /**
   * 从无选区的浮层退出，其他屏幕有选区时请求备份。
   * @returns {void} 无返回值。
   */
  closeEmpty: () => {
    ipcRenderer.send("capture:close-empty");
  },

  /**
   * 监听从其他屏幕退出时发来的选区备份请求。
   * @param callback 合成当前选区和标注的回调。
   * @returns 移除备份监听的函数。
   */
  onBackup: (callback: () => void) => {
    const backup = (): void => {
      callback();
    };

    ipcRenderer.on("capture:backup", backup);

    return () => {
      ipcRenderer.removeListener("capture:backup", backup);
    };
  },

  /**
   * 提交本屏选区坐标，供后续重复截图使用。
   * @param box 原图像素坐标中的选区。
   * @returns {void} 无返回值。
   */
  remember: (box: IRect) => {
    ipcRenderer.send("capture:remember", box);
  },

  /**
   * 重新获取当前屏幕的图像并生成临时图片地址。
   * @returns 由调用方负责释放的图片地址。
   */
  refresh: async (): Promise<string> => {
    return imageSource(await ipcRenderer.invoke("capture:refresh"));
  },

  /**
   * 同时刷新当前屏幕的图像和自动选窗数据。
   * @returns 新图片的临时地址及同帧的窗口和光标信息。
   */
  refreshFrame: async (): Promise<IWindowHints & { source: string }> => {
    const data: IFrameImage & IWindowHints = await ipcRenderer.invoke("capture:refresh");

    return {
      source: imageSource(data),
      windows: data.windows,
      cursor: data.cursor
    };
  },

  /**
   * 普通位图优先直接解码到画布，初始指针随首帧独立于窗口列表传递。
   * @returns 截图资源与框选信息，会话结束时可返回 undefined。
   */
  frame: async (): Promise<ICaptureFrame | undefined> => {
    const frame: (IFrameImage & Omit<ICaptureFrame, "source" | "decoded" | "pendingHints"> & {
      hintsPending?: boolean;
      timing?: boolean;
    }) | undefined = await ipcRenderer.invoke("capture:frame");

    if (frame) {

      // 在位图解码前发起后续请求，选窗异常不影响原图和手动框选。
      const pendingHints = frame.hintsPending && ipcRenderer.invoke("capture:window-hints").catch(() => {
        return {};
      });

      const decoded = !frame.scrolling && frame.mime === "image/bmp" ? bitmapCanvas(frame.bytes) : undefined;

      if (decoded && frame.timing) {
        ipcRenderer.send("capture:decoded");
      }

      return {
        ...pendingHints && {
          pendingHints
        },
        ...decoded ? {
          source: "",
          decoded
        } : {
          source: imageSource(frame)
        },
        ...(frame.windows || frame.cursor) && {
          windows: frame.windows,
          cursor: frame.cursor
        },
        canExtract: frame.canExtract,
        scrolling: frame.scrolling,
        initial: frame.initial
      };
    }
  },

  /**
   * 通知主进程当前屏幕的首帧已绘制完成。
   * @returns {void} 无返回值。
   */
  ready: () => {
    return ipcRenderer.send("capture:ready");
  },

  /**
   * 结束本轮截图并放弃成图。
   * @returns {void} 无返回值。
   */
  cancel: () => {
    return ipcRenderer.send("capture:finish");
  },

  /**
   * 交付已合成的截图，并可请求打开文字识别工具。
   * @param png 最终截图的 PNG 数据。
   * @param extract 是否将成图转交文字识别。
   * @returns {void} 无返回值。
   */
  finish: (png: Uint8Array, extract = false) => {
    return ipcRenderer.send("capture:finish", png, extract);
  }
};
