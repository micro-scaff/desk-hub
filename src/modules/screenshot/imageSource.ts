/**
 * 在预加载进程内为截图资源创建临时地址。
 */
import type IFrameImage from "./types/IFrameImage";

/**
 * 在预加载脚本里创建临时地址，避免整屏像素再跨一次 contextBridge。地址由浮层释放。
 * @param frame 待显示的截图帧。
 * @param frame.bytes 图像文件字节。
 * @param frame.mime 图像的媒体类型。
 * @returns 供浮层加载和释放的临时图片地址。
 */
export default function imageSource({
  bytes, mime
}: IFrameImage): string {
  return URL.createObjectURL(new Blob([
    bytes
  ], {
    type: mime
  }));
}
