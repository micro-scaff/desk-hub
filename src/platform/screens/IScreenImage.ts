import type {
  Display
} from "electron";

import type IRect from "@/shared/utils/geometry/IRect";

/**
 * 保留显示器信息和对应的原图，按同一显示器的边界创建截图浮层。
 * @property windows 可选的窗口边界，按前后层级排列并换算至该屏原图像素。
 */
interface IScreenImage {
  display: Display;
  bytes: Uint8Array;
  windows?: IRect[];
  mime: "image/bmp" | "image/png";
}

export type { IScreenImage as default };
