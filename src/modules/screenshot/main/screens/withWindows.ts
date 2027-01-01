/**
 * 首帧像素和系统窗口列表分别交付，刷新仍按原有协议一次返回。
 */
import type {
  BrowserWindow
} from "electron";

import combineSignals from "@/platform/screens/combineSignals";
import windowSnapshot from "@/platform/screens/windowSnapshot";
import type IScreenImage from "@/platform/screens/IScreenImage";

import type captureTiming from "./captureTiming";

interface IFirstFrame {
  getOverlays?: () => BrowserWindow[];
  mark?: ReturnType<typeof captureTiming>;
}

const pending = new WeakMap<IScreenImage, Promise<void>>();

/**
 * 将候选窗口绑定到本次取屏的原图，首帧不等窗口枚举。
 * @param enabled 本轮是否开启自动选窗。
 * @param exclude 被取屏过程排除的窗口。
 * @param signal 当前会话的取消信号。
 * @param images 已启动的取屏请求。
 * @param getPetWindow 获取仅需从候选中排除的桌宠层。
 * @param first 首帧调度信息，省略时等待窗口和画面全部就绪。
 * @returns 本次采集的屏幕画面，取屏失败时保留原有回退语义。
 */
function withWindows<T extends IScreenImage[] | undefined>(
    enabled: boolean | undefined,
    exclude: BrowserWindow[],
    signal: AbortSignal,
    images: Promise<T>,
    getPetWindow?: () => BrowserWindow | undefined,
    first?: IFirstFrame
): Promise<T> {
  if (!enabled) {
    return images;
  }

  const pet = getPetWindow?.();

  const ignored = pet && !pet.isDestroyed() && pet.isVisible() ? [
    ...exclude,
    pet
  ] : exclude;

  const attempt = new AbortController();

  const stop = combineSignals([
    signal,
    attempt.signal
  ]);

  const snapshot = windowSnapshot(ignored, stop, first?.getOverlays).then(project => {
    if (!stop.aborted) {
      first?.mark?.("windows");
    }

    return project;
  });

  return images.then(frames => {
    if (!frames || signal.aborted) {

      // 原生取屏失败后立即走 Electron，旧窗口列表与新画面不能混用。
      attempt.abort();

      return frames;
    }

    const done = snapshot.then(project => {
      if (!stop.aborted) {
        for (const image of frames) {
          const candidates = project(image);

          if (candidates.length > 0) {
            image.windows = candidates;
          }
        }
      }

      for (const image of frames) {
        pending.delete(image);
      }

      attempt.abort();
    });

    if (first) {
      for (const image of frames) {
        pending.set(image, done);
      }
    } else {
      return done.then(() => {
        return frames;
      });
    }

    return frames;
  }, error => {
    attempt.abort();

    throw error;
  });
}

/**
 * 查询指定原图尚未完成的窗口枚举，已就绪或未启用时返回空。
 * @param image 当前浮层持有的原图。
 * @returns 候选边界写入原图后的完成信号。
 */
withWindows.pending = (image: IScreenImage): Promise<void> | undefined => {
  return pending.get(image);
};

export default withWindows;
