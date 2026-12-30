/**
 * Electron 22 缺少 AbortSignal.any。保留最先中止的原因，并在每帧结束时移除其余监听器。
 * @param signals 本次采集需要监听的取消信号。
 * @returns 任意输入信号中止时随之中止的信号。
 */
export default function combineSignals(signals: AbortSignal[]): AbortSignal {
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any(signals);
  }

  const controller = new AbortController();

  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);

      break;
    }

    signal.addEventListener("abort", () => {
      controller.abort(signal.reason);
    }, {
      once: true,
      signal: controller.signal
    });
  }

  return controller.signal;
}
