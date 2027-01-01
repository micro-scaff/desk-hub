/**
 * 描述采集设备、输出画质和画面覆盖层的配置。
 */
import type IBox from "./IBox";
import type IMask from "./IMask";

/**
 * 录制参数，位置为归一化坐标，音量为零到一，画质单位为每秒比特数。
 */
interface IOptions {
  mode: "screen" | "window" | "region" | "audio";
  sourceId: string;
  region?: IBox;
  height: number;
  fps: number;
  bitrate: number;
  appAudio: boolean;
  system: boolean;
  mic: boolean;
  micId: string;
  systemVolume: number;
  micVolume: number;
  denoise: boolean;
  echo: boolean;
  duck: boolean;
  camera: boolean;
  cameraId: string;
  cameraBox: IBox;
  circle: boolean;
  highlight: boolean;
  clicks: boolean;
  keys: boolean;
  watermark: string;
  watermarkImage: string;
  watermarkTime: boolean;
  watermarkBox: IBox;
  masks: IMask[];

  /**
   * 首次框选遮挡时所用的完整来源缩略图，宽高均为未裁剪的图像像素。
   */
  maskSource?: {
    id: string;
    width: number;
    height: number;
  };
  live: boolean;
  burnLive: boolean;
}

export default IOptions;
