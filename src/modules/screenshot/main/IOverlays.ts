/**
 * 定义同一轮截图的多屏浮层调度接口。
 */
import type {
  BrowserWindow
} from "electron";

import type IScreenImage from "@/platform/screens/IScreenImage";

import type captureTiming from "./screens/captureTiming";
import type createOverlayFrame from "./screens/createOverlayFrame";

/**
 * 管理首帧展示、活动窗口查询和整轮截图的结束操作。
 */
interface IOverlays {
  show: (screens: Promise<IScreenImage[]>, focusId?: number, mark?: ReturnType<typeof captureTiming>) => Promise<Uint8Array | undefined>;
  windows: () => BrowserWindow[];
  frame: (senderId: number) => ReturnType<typeof createOverlayFrame> | undefined;
  finish: (png?: Uint8Array, error?: Error) => void;
}

export type { IOverlays as default };
