type TStage = "native" | "fallback" | "electron" | "captured" | "dispatch" | "painted" | "shown";

/**
 * 本地诊断只记录从倒计时结束起的累计毫秒数，不记录画面、窗口标题或选区。
 */
export default function captureTiming(): ((stage: TStage) => void) | undefined {
  if (process.env.DESKHUB_CAPTURE_TIMING !== "1") {
    return;
  }

  const start = performance.now();

  const times: Partial<Record<TStage, number>> = {};

  return stage => {
    times[stage] = Math.round((performance.now() - start) * 10) / 10;

    if (stage === "shown") {
      console.info("[DeskHub capture ms]", JSON.stringify(times));
    }
  };
}
