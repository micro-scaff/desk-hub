import {
  use,
  useEffectEvent,
  useLayoutEffect,
  useRef
} from "react";
import type {
  RefObject
} from "react";

import type {
  IRect
} from "../utils/geometry";
import type {
  TOutput
} from "../types";
import CaptureContext from "../components/Overlay/CaptureContext";

/**
 * 让刷新和导出互斥，并在其他屏幕请求退出时交付最近确认的选区。
 * @param overlay 是否为取屏浮层。
 * @param selection 已确认的选区，悬停时为空。
 * @param output 使用当前标注输出图片。
 * @returns 当前画面的操作锁，主窗口单独维护。
 */
export default function useCaptureOutput(
    overlay: boolean,
    selection: IRect | undefined,
    output: (action: TOutput) => Promise<void>
): RefObject<boolean> {
  const {
    processingRef
  } = use(CaptureContext);

  const localRef = useRef(false);

  const backup = useEffectEvent(() => {
    if (selection && !document.querySelector("dialog[open], [data-floating-panel]")) {
      void output("backup");
    }
  });

  useLayoutEffect(() => {
    if (!overlay || !selection) {
      return;
    }

    const {
      capture
    } = window.deskHub;

    capture.selected();

    return capture.onBackup(backup);
  }, [
    overlay,
    selection
  ]);

  return processingRef ?? localRef;
}
