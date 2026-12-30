/**
 * 主进程传给截图浮层的单帧图像字节与媒体类型。
 */
interface IFrameImage {
  bytes: Uint8Array<ArrayBuffer>;
  mime: "image/bmp" | "image/png";
}

export type { IFrameImage as default };
