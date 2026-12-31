import type {
  ICallbacks,
  IOptions
} from "../types";
import geometry from "../utils/geometry";
import drawEffects from "./drawEffects";
import drawCamera from "./drawCamera";
import drawWatermark from "./drawWatermark";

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
 * @returns 固定尺寸的视频轨和回收定时器的函数。
 */
export default function composite(video: HTMLVideoElement, scene: IScene, frame: ICallbacks["frame"], fail: (error: Error) => void): {
  track: MediaStreamTrack;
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

  const {
    width, height
  } = geometry(videoWidth, videoHeight, limit, region);

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d", {
    alpha: false
  });

  if (!ctx) {
    throw new Error("无法创建录制画布，请降低分辨率后再试。");
  }

  const [
    track
  ] = canvas.captureStream(0).getVideoTracks() as CanvasCaptureMediaStreamTrack[];

  function render(context: CanvasRenderingContext2D): void {
    const {
      options, camera, watermark
    } = scene;

    const area = {
      x: 0,
      y: 0,
      width,
      height
    };

    context.fillStyle = "#000";
    context.fillRect(0, 0, width, height);

    if (video.readyState >= 2 && video.videoWidth >= 2 && video.videoHeight >= 2) {
      const {
        x, y, w, h
      } = geometry(video.videoWidth, video.videoHeight, limit, region);

      // 窗口尺寸变化时维持原来的输出尺寸，等比缩放，避免拉伸。
      const scale = Math.min(width / w, height / h);

      const dw = Math.round(w * scale);

      const dh = Math.round(h * scale);

      area.x = Math.floor((width - dw) / 2);
      area.y = Math.floor((height - dh) / 2);
      area.width = dw;
      area.height = dh;
      context.drawImage(video, x, y, w, h, area.x, area.y, dw, dh);
    }

    if (camera && options.camera) {
      drawCamera(context, camera, options);
    }

    drawWatermark(context, options, watermark);
    drawEffects(context, options, frame(), area);

    // 最后覆盖，向外取整以避免边缘半透明像素暴露内容。
    context.fillStyle = "#111827";

    for (const box of options.masks) {
      const left = Math.floor(box.x * area.width);

      const top = Math.floor(box.y * area.height);

      const right = Math.ceil((box.x + box.width) * area.width);

      const bottom = Math.ceil((box.y + box.height) * area.height);

      context.fillRect(area.x + left, area.y + top, right - left, bottom - top);
    }

    track.requestFrame();
  }

  // 后台最小化时不依赖 requestAnimationFrame，主进程仅在会话期间关闭定时器限流。
  let timer: number | undefined;

  function halt(): void {
    window.clearInterval(timer);
    video.removeEventListener("resize", verifySize);
    track.stop();
  }

  // 调整窗口或切换显示器分辨率后，原选区可能不再盖住敏感内容。首个新尺寸帧也不能写入。
  function verifySize(): boolean {
    if (scene.options.masks.length > 0 && (video.videoWidth !== videoWidth || video.videoHeight !== videoHeight)) {
      halt();
      fail(new Error("录制源尺寸已变化，为防止隐私遮挡错位，已停止录制。请重新设置遮挡区域。"));

      return false;
    }

    return true;
  }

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

  video.addEventListener("resize", verifySize);
  timer = window.setInterval(tick, 1000 / fps);
  tick();

  return {
    track,
    close(): void {
      halt();
      canvas.width = 0;
      canvas.height = 0;
    }
  };
}
