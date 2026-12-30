import type {
  Rectangle
} from "electron";

import type TScrollHandler from "./TScrollHandler";

/**
 * 截图会话与滚动截图之间启动任务、提交选区的接口。
 */
interface IScrollCapture {

  /**
   * 启动滚动截图会话并在选区确认后交付首帧。
   * @param run 接收首帧、选区和取消信号的采集函数。
   * @returns 拼接后的图片数据，取消或没有结果时返回 undefined。
   */
  startScroll: (run: TScrollHandler) => Promise<Uint8Array | undefined>;

  /**
   * 从发起框选的截图浮层提交滚动采集区域。
   * @param senderId 提交选区的渲染内容标识。
   * @param box 屏幕原图像素坐标下的选区矩形。
   * @returns {void} 无返回值。
   */
  selectRegion: (senderId: number, box: Rectangle) => void;
}

export type { IScrollCapture as default };
