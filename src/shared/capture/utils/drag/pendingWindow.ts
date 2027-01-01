/**
 * 仅推迟依赖窗口边界的单击命中判定，手动框选不等待系统枚举。
 */
import type IWindowHints from "@/shared/contracts/capture/IWindowHints";

import type {
  IPoint,
  IRect
} from "../geometry";
import windowAt from "./windowAt";

/**
 * 按下时固定指针位置，后续输入或失焦立即取消尚未确认的单击。
 * @param pending 本帧窗口候选列表。
 * @param point 按下位置，未提供时使用同屏指针快照。
 * @param select 提交命中选区的操作。
 * @param fallback 未命中时的备选区域，未指定时保持选区不变。
 * @returns 取消本次等待的操作。
 */
export default function pendingWindow(
    pending: Promise<IWindowHints>,
    point: IPoint | undefined,
    select: (box: IRect) => void,
    fallback?: IRect
): () => void {
  const controller = new AbortController();

  const {
    signal
  } = controller;

  const cancel = (): void => {
    controller.abort();
  };

  for (const type of [
    "pointerdown",
    "keydown",
    "blur"
  ]) {
    window.addEventListener(type, cancel, {
      signal,
      capture: true
    });
  }

  void pending.then(hints => {
    if (signal.aborted) {
      return;
    }

    cancel();
    const box = windowAt(hints.windows, point ?? hints.cursor) ?? fallback;

    if (box) {
      select(box);
    }
  });

  return cancel;
}
