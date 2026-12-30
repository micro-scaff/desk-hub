import type {
  BrowserWindow
} from "electron";

import windowSnapshot from "@/platform/screens/windowSnapshot";
import type IScreenImage from "@/platform/screens/IScreenImage";

/**
 * 与本轮取屏并行取得一次窗口快照，超时或失败时仍可手动框选。
 * @param enabled 本轮是否开启自动选窗。
 * @param exclude 被取屏过程排除的窗口。
 * @param signal 当前会话的取消信号。
 * @param images 已启动的取屏请求。
 * @param getPetWindow 获取当前透明宠物层，仅从候选列表排除，不改变画面。
 * @returns 带有各自窗口边界的原图，保留原取屏失败与回退语义。
 */
export default function withWindows<T extends IScreenImage[] | undefined>(
    enabled: boolean | undefined,
    exclude: BrowserWindow[],
    signal: AbortSignal,
    images: Promise<T>,
    getPetWindow?: () => BrowserWindow | undefined
): Promise<T> {
  if (!enabled) {
    return images;
  }

  // 宠物层覆盖整个工作区，保留桌宠时也应允许点选下方的应用窗口。
  const pet = getPetWindow?.();

  const ignored = pet && !pet.isDestroyed() && pet.isVisible() ? [
    ...exclude,
    pet
  ] : exclude;

  return Promise.all([
    images,
    windowSnapshot(ignored, signal)
  ]).then(([
    frames,
    windows
  ]) => {
    if (frames && !signal.aborted) {
      for (const image of frames) {
        const candidates = windows(image);

        if (candidates.length > 0) {
          image.windows = candidates;
        }
      }
    }

    return frames;
  });
}
