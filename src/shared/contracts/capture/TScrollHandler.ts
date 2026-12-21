import type {
  Rectangle
} from "electron";

import type {
  IScreenImage
} from "@/platform/screens";

/** 在截图会话释放前交接选中屏幕的干净首帧，保证滚动期间窗口保持隐藏。 */
type TScrollHandler = (first: IScreenImage, box: Rectangle, signal: AbortSignal) => Promise<Uint8Array | undefined>;

export type { TScrollHandler as default };
