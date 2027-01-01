/**
 * 根据实际画中画尺寸和录制帧率选择摄像头采集参数。
 */
import type {
  IOptions
} from "../types";
import geometry from "../utils/geometry";

/**
 * 选取能覆盖画中画的常用采集尺寸，避免小窗始终解码高清画面。
 * @param options 录制画幅、裁剪区域和摄像头位置。
 * @param source 已解码的录制源，尺寸未知时沿用原有高清档。
 * @returns 摄像头的理想宽高，单位为像素。
 */
function cameraSize(options: IOptions, source?: HTMLVideoElement): [number, number] {
  if (source?.videoWidth && source.videoHeight) {
    const region = options.mode === "region" ? options.region : undefined;

    const output = geometry(source.videoWidth, source.videoHeight, options.height, region);

    const width = options.cameraBox.width * output.width;

    const height = options.cameraBox.height * output.height;

    const diameter = Math.min(width, height);

    if (options.circle ? diameter <= 480 : width <= 640 && height <= 480) {
      return [
        640,
        480
      ];
    }

    if (options.circle ? diameter > 720 : width > 1280 || height > 720) {
      return [
        1920,
        1080
      ];
    }
  }

  return [
    1280,
    720
  ];
}

/**
 * 先协商理想参数，设备选中低帧率模式时再尝试优先保障流畅度。
 * @param options 摄像头设备标识和录制设置。
 * @param source 屏幕或窗口视频，用于计算输出分辨率。
 * @returns 已获取的视频流，设备无法提高帧率时保留原有可用模式。
 */
export default async function openCamera(options: IOptions, source?: HTMLVideoElement): Promise<MediaStream> {
  const [
    width,
    height
  ] = cameraSize(options, source);

  const target = Math.min(30, options.fps);

  const video: MediaTrackConstraints = {
    deviceId: options.cameraId ? {
      exact: options.cameraId
    } : undefined,
    width: {
      ideal: width
    },
    height: {
      ideal: height
    },
    frameRate: {
      ideal: target
    }
  };

  const stream = await navigator.mediaDevices.getUserMedia({
    video
  });

  const [
    track
  ] = stream.getVideoTracks();

  try {
    const actual = track?.getSettings?.().frameRate;

    if (actual && actual < target && track.applyConstraints) {
      const maximum = track.getCapabilities?.().frameRate?.max ?? target;

      const preferred = Math.min(target, maximum);

      if (preferred > actual) {
        await track.applyConstraints({
          ...video,
          frameRate: {
            min: preferred,
            ideal: preferred
          }
        });
      }
    }
  } catch {

    // 老设备可能无法查询能力，或只在其他画幅下支持目标帧率。
  }

  return stream;
}
