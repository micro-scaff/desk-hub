import type TAnnotation from "@/shared/capture/utils/drawing/TAnnotation";

import type ICaptureOptions from "./ICaptureOptions";

/**
 * 截图编辑器的底图、初始标注及载入、粘贴和清空画板的操作。
 */
interface IScreenshotSource {
  source?: string;
  initialMarks?: TAnnotation[];
  captureState: "idle" | "locked" | "busy";
  errorMessage: string;

  /**
   * 读取本地图片或发起截图，解码成功后更新画板。
   * @param input 待载入图片或发起取屏的标记。
   * @param options 本次截图的可选配置。
   * @param initialMarks 随图片还原的标注列表。
   * @returns 请求处理完成的任务，发生错误时更新编辑器提示。
   */
  load: (input: Blob | "capture", options?: ICaptureOptions, initialMarks?: TAnnotation[]) => Promise<void>;

  /**
   * 请求从剪贴板载入图片。
   * @returns {void} 无返回值。
   */
  paste: () => void;

  /**
   * 清空画板和标注，同时使正在载入的图片失效。
   * @returns {void} 无返回值。
   */
  clearBoard: () => void;

  /**
   * 关闭最近一次图片载入失败的提示。
   * @returns {void} 无返回值。
   */
  dismissError: () => void;
}

export type { IScreenshotSource as default };
