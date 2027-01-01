/**
 * 以固定帧率合成录制画面，隐私遮挡完成后才提交给预览和编码器。
 */
import type {
  ICallbacks,
  IOptions
} from "../types";
import geometry from "../utils/geometry";
import message from "../utils/message";
import createMaskPainter from "./createMaskPainter";
import maskRects from "./maskRects";
import videoArea from "./videoArea";
import drawEffects from "./drawEffects";
import drawCamera from "./drawCamera";
import drawWatermark from "./drawWatermark";
import frameClock from "./frameClock";

interface IScene {
  options: IOptions;
  camera?: HTMLVideoElement;
  watermark?: HTMLImageElement;
}

/**
 * 将选区裁剪、画中画和叠加层统一绘到离屏画布，只编码最终画面。
 * @param video 指定显示器或应用窗口的实时视频。
 * @param scene 可随录制更新的画中画、水印和特效。
 * @param frame 读取本帧的鼠标位置、标注及字幕。
 * @param fail 合成失败后终止录制。
 * @returns 固定尺寸的视频轨、预览调度和回收函数。
 */
export default function composite(video: HTMLVideoElement, scene: IScene, frame: ICallbacks["frame"], fail: (error: Error) => void): {
  track: MediaStreamTrack;
  pause: () => void;
  resume: () => boolean;
  close: () => void;
} {
  const canvas = document.createElement("canvas");

  const {
    mode, height: limit, fps
  } = scene.options;

  const region = mode === "region" ? scene.options.region : undefined;

  if (mode === "region" && !region) {
    throw new Error("请先选择录制区域。");
  }

  const {
    videoWidth, videoHeight
  } = video;

  const initial = geometry(videoWidth, videoHeight, limit, region);

  const {
    width, height
  } = initial;

  const initialArea = videoArea(initial, initial);

  const masks = maskRects(scene.options, video, initial, initialArea);

  const paintMasks = createMaskPainter(masks, width, height);

  canvas.width = width;
  canvas.height = height;

  // 只有开启遮挡时才单独分配输出画布，预览和编码器均不会接触合成中的未遮挡帧。
  const output = masks.length > 0 ? document.createElement("canvas") : canvas;

  if (output !== canvas) {
    output.width = width;
    output.height = height;
  }

  const ctx = canvas.getContext("2d", {
    alpha: false
  });

  const target = output === canvas ? ctx : output.getContext("2d", {
    alpha: false
  });

  if (!ctx || !target) {
    throw new Error("无法创建录制画布，请降低分辨率后再试。");
  }

  const [
    track
  ] = output.captureStream(0).getVideoTracks() as CanvasCaptureMediaStreamTrack[];

  /**
   * 所有叠加层绘制结束后按各遮挡的样式处理敏感区域并提交完整帧。
   * @param context 合成画布的绘图上下文。
   * @returns {void} 无返回值。
   */
  const render = (context: CanvasRenderingContext2D): void => {
    const {
      options, camera, watermark
    } = scene;

    const unchanged = video.videoWidth === videoWidth && video.videoHeight === videoHeight;

    let area = initialArea;

    context.fillStyle = "#000";
    context.fillRect(0, 0, width, height);

    if (video.readyState >= 2 && video.videoWidth >= 2 && video.videoHeight >= 2) {
      const crop = unchanged ? initial : geometry(video.videoWidth, video.videoHeight, limit, region);

      area = unchanged ? initialArea : videoArea(crop, initial);
      context.drawImage(video, crop.x, crop.y, crop.w, crop.h, area.x, area.y, area.width, area.height);
    }

    if (camera && options.camera) {
      drawCamera(context, camera, options);
    }

    drawWatermark(context, options, watermark);
    drawEffects(context, options, frame(area.width, area.height), area);

    if (masks.length > 0) {
      paintMasks(context);
      target.drawImage(canvas, 0, 0);
    }

    track.requestFrame();
  };

  let clock: ReturnType<typeof frameClock>;

  /**
   * 停止采样，避免后续尺寸事件再次触发停止。
   * @returns {void} 无返回值。
   */
  function halt(): void {
    clock.close();
    video.removeEventListener("resize", verifySize);
    track.stop();
  }

  /**
   * 首个尺寸变化的画面也不能进入已启用遮挡的录制。
   * @returns 是否可以继续合成。
   */
  function verifySize(): boolean {
    if (masks.length > 0 && (video.videoWidth !== videoWidth || video.videoHeight !== videoHeight)) {
      halt();
      fail(new Error(message("maskResized")));

      return false;
    }

    return true;
  }

  /**
   * 使用最新画面合成一帧，绘制失败时禁止继续编码。
   * @returns {void} 无返回值。
   */
  const tick = (): void => {
    try {
      if (verifySize()) {
        render(ctx);
      }
    } catch (error) {
      halt();
      fail(error instanceof Error ? error : new Error(String(error)));
    }
  };

  clock = frameClock(fps, tick, window.deskHub?.recorder.onVisibility);

  video.addEventListener("resize", verifySize);
  tick();

  return {
    track,
    pause: clock.pause,
    resume: clock.resume,

    /**
     * 回收合成和输出画布。
     * @returns {void} 无返回值。
     */
    close(): void {
      halt();
      canvas.width = 0;
      canvas.height = 0;

      if (output !== canvas) {
        output.width = 0;
        output.height = 0;
      }
    }
  };
}
