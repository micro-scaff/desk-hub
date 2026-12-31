import type {
  IConfig
} from "../../types";
import message from "../message";

function summary(keys: (string | false)[], fallback: string): string {
  return keys.filter(Boolean).map(key => {
    return message(String(key));
  }).join(" · ") || message(fallback);
}

/**
 * 使用真实的录制参数概括设置分组，未开启的功能不计入摘要。
 * @param v 录制面板配置。
 * @returns 四个分组入口对应的简短说明。
 */
export default function summarize(v: IConfig): Record<string, string> {
  const timer = v.schedule
    ? v.schedule.replace("T", " ")
    : (v.countdown ? `${message("countdown")} ${v.countdown} ${message("secondsUnit")}` : message("noDelay"));

  return {
    effects: summary([
      v.camera && "camera",
      v.highlight && "highlight",
      v.clicks && "clicks",
      v.keys && "keys",
      Boolean(v.watermark || v.watermarkImage || v.watermarkTime) && "overlayBrand"
    ], "screenHint"),
    audioOptions: summary([
      v.denoise && "denoiseShort",
      v.echo && "echoShort",
      v.duck && "duckShort"
    ], "audioHint"),
    caption: summary([
      v.live && "live",
      v.auto && "automaticShort"
    ], "captionOff"),
    timer: v.duration ? `${timer} · ${v.duration} ${message("minutesUnit")}` : timer
  };
}
