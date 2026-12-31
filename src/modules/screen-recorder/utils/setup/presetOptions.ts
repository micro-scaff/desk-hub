import type {
  IConfig
} from "../../types";
import config from "./config";

/**
 * 只覆盖场景预设控制的选项，保留用户已配置的水印、摄像头、音量和计划时间等。
 * @param name 用户选择的录制预设。
 * @returns 对当前录制设置的增量修改。
 */
export default function presetOptions(name: string): Partial<IConfig> {
  if (name === "custom") {
    return {
      preset: name
    };
  }

  const {
    preset, height, fps, bitrate, system, mic, duck, auto, highlight, clicks
  } = config(name);

  return {
    preset,
    height,
    fps,
    bitrate,
    system,
    mic,
    duck,
    auto,
    highlight,
    clicks,
    ...(auto && {
      burnLive: false
    })
  };
}
