import type {
  Display
} from "electron";

/** 保留显示器信息和对应的原图，按同一显示器的边界创建截图浮层。 */
interface IScreenImage {
  display: Display;
  png: Uint8Array;
}

export type { IScreenImage as default };
