type TStage = "native" | "fallback" | "electron" | "captured" | "dispatch" | "painted" | "shown";

/**
 * 记录倒计时结束后各截图阶段的累计耗时，不记录画面、窗口标题或选区。
 * @returns 阶段计时回调，未启用本地诊断时返回 undefined。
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
