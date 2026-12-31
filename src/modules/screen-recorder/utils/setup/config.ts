import type {
  IConfig,
  IOptions
} from "../../types";

/**
 * 构造独立预设，原始分辨率用零表示，计时与自动转写仅在用户设置后启用。
 * @param preset 使用场景。
 * @returns 包含画面和声音参数的配置。
 */
export default function config(preset = "custom"):IConfig {
  const feedback = preset === "feedback";

  const hd = preset === "hd";

  const meeting = preset === "meeting";

  const tutorial = preset === "tutorial";

  const options:IOptions = {
    mode: "screen",
    sourceId: "",
    height: hd ? 0 : (feedback ? 720 : 1080),
    fps: hd ? 60 : (feedback || meeting ? 15 : 30),
    bitrate: hd ? 20_000_000 : (feedback ? 2_500_000 : 8_000_000),
    appAudio: false,
    system: !feedback,
    mic: meeting || tutorial,
    micId: "",
    systemVolume: 0.8,
    micVolume: 1,
    denoise: true,
    echo: true,
    duck: tutorial,
    camera: false,
    cameraId: "",
    cameraBox: {
      x: 0.73,
      y: 0.62,
      width: 0.24,
      height: 0.32
    },
    circle: true,
    highlight: tutorial,
    clicks: tutorial || feedback,
    keys: false,
    watermark: "",
    watermarkImage: "",
    watermarkTime: false,
    watermarkBox: {
      x: 0.05,
      y: 0.06,
      width: 0.24,
      height: 0.12
    },
    masks: [],
    live: false,
    burnLive: false
  };

  return {
    ...options,
    preset,
    auto: meeting || tutorial,
    countdown: 3,
    duration: 0,
    schedule: "",
    hideExtras: true,
    hideBar: false
  };
}
