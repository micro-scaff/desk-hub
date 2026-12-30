import type {
  Rectangle
} from "electron";

import type {
  IScreenImage
} from "@/platform/screens";

/**
 * 在截图会话释放前交接选中屏幕的干净首帧，保证滚动期间窗口保持隐藏。
 * @param first 隐藏相关窗口后取得的屏幕首帧。
 * @param box 用户选定的滚动截图区域。
 * @param signal 会话中止时用于停止采集的信号。
 * @returns 滚动拼接后的图像字节，未生成结果时返回 undefined。
 */
type TScrollHandler = (first: IScreenImage, box: Rectangle, signal: AbortSignal) => Promise<Uint8Array | undefined>;

export type { TScrollHandler as default };
