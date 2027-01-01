/**
 * 截图分段诊断仅记录相对毫秒数和本次屏幕序号，不记录按键、屏幕内容或窗口信息。
 */
type TStage = "start" | "native" | "fallback" | "electron" | "windows" | "captured" | "dispatch" |
  "painted" | "shown" | "focused" | "busy" | "failed" | "cancelled";

type TScreen = "warm" | "loading" | "cold" | "sent" | "decoded" | "ready";

interface IMark {
  (stage: TStage): void;
  screen: (index: number, stage: TScreen) => void;
}

/**
 * 默认从截图服务入口开始计时，主动倒计时在结束后重新计时。
 * @param start 快捷键或菜单回调的单调时钟起点，单位为毫秒。
 * @returns 当前会话的计时函数，未打开诊断时返回 undefined。
 */
export default function captureTiming(start?: number): IMark | undefined {
  if (process.env.DESKHUB_CAPTURE_TIMING !== "1") {
    return;
  }

  const origin = start ?? performance.now();

  const times: Record<string, number> = {};

  /**
   * 更新阶段耗时。晚于显示请求的焦点与选窗事件也要可见。
   * @param stage 当前会话的阶段名称。
   * @returns {void} 无返回值。
   */
  function mark(stage: TStage): void {
    times[stage] = Math.round((performance.now() - origin) * 10) / 10;

    if (times.shown !== undefined || stage === "busy" || stage === "failed" || stage === "cancelled") {
      console.info("[DeskHub capture ms]", JSON.stringify(times));
    }
  }

  mark.screen = (index: number, stage: TScreen): void => {
    times[`screen${index}.${stage}`] = Math.round((performance.now() - origin) * 10) / 10;
  };

  return mark;
}
