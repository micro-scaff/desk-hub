/**
 * 将同一张底图的迟到窗口列表与画布生命周期分开管理。
 */
import {
  useLayoutEffect,
  useState
} from "react";

import type IWindowHints from "@/shared/contracts/capture/IWindowHints";

interface ISource extends IWindowHints {
  pendingHints?: Promise<IWindowHints>;
}

/**
 * 只合并当前首帧的选窗结果，避免重置编辑器、释放底图或覆盖 F5 的新画面。
 * @param frame 当前浮层画面及可选的异步窗口请求。
 * @returns 已经可用的候选窗口信息，或等待单击命中判定的请求。
 */
export default function useWindowHints(frame?: ISource): ISource {
  const pending = frame?.pendingHints;

  const [
    result,
    setResult
  ] = useState<{
    request: Promise<IWindowHints>;
    hints: IWindowHints;
  }>();

  useLayoutEffect(() => {
    if (!pending) {
      return;
    }

    let current = true;

    void pending.then(hints => {
      if (current) {
        setResult({
          request: pending,
          hints
        });
      }
    });

    return () => {
      current = false;
    };
  }, [
    pending
  ]);

  if (pending && result?.request === pending) {

    // 枚举超时或失败时保留初始取点位置，避免微调起点突然跳回屏幕中心。
    if (!result.hints.windows && !result.hints.cursor && frame?.cursor) {
      return {
        cursor: frame.cursor
      };
    }

    return result.hints;
  }

  return {
    windows: frame?.windows,
    cursor: frame?.cursor,
    pendingHints: pending
  };
}
