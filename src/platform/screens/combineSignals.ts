/** Electron 22 缺少 AbortSignal.any。保留最先中止的原因，并在每帧结束时移除其余监听器。 */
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
