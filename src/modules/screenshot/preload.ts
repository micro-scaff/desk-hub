import {
  ipcRenderer
} from "electron";

import type {
  IPoint,
  IRect
} from "@/shared/utils/geometry";

import type ICaptureOptions from "./types/ICaptureOptions";
import type IFrameImage from "./types/IFrameImage";
import bitmapCanvas from "./bitmapCanvas";

interface IHints {
  windows?: IRect[];
  cursor?: IPoint;
}

interface ICaptureFrame extends IHints {
  source: string;
  decoded?: HTMLCanvasElement;
  canExtract: boolean;
  scrolling: boolean;
  initial?: IRect;
}

/**
 * 在预加载脚本里创建临时地址，避免整屏像素再跨一次 contextBridge。地址由浮层释放。
 * @param frame 待显示的截图帧。
 * @param frame.bytes 图像文件字节。
 * @param frame.mime 图像的媒体类型。
 * @returns 供浮层加载和释放的临时图片地址。
 */
function imageSource({
  bytes, mime
}: IFrameImage): string {
  return URL.createObjectURL(new Blob([
    bytes
  ], {
    type: mime
  }));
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
  refreshFrame: async (): Promise<IHints & { source: string }> => {
    const data: IFrameImage & IHints = await ipcRenderer.invoke("capture:refresh");

    return {
      source: imageSource(data),
      windows: data.windows,
      cursor: data.cursor
    };
  },

  /**
   * 等待浮层关联本轮取屏，普通位图优先直接解码到画布。
   * @returns 截图资源与框选信息，会话结束时可返回 undefined。
   */
  frame: async (): Promise<ICaptureFrame | undefined> => {
    const frame: (IFrameImage & Omit<ICaptureFrame, "source" | "decoded">) | undefined = await ipcRenderer.invoke("capture:frame");

    if (frame) {
      const decoded = !frame.scrolling && frame.mime === "image/bmp" ? bitmapCanvas(frame.bytes) : undefined;

      return {
        ...decoded ? {
          source: "",
          decoded
        } : {
          source: imageSource(frame)
        },
        ...frame.windows && {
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
