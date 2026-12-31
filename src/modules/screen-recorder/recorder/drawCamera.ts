import type {
  IOptions
} from "../types";

/**
 * 按画中画框居中裁剪摄像头；圆形始终保持正圆。
 * @param ctx 输出画布的二维上下文。
 * @param camera 正在播放的本地摄像头画面。
 * @param options 归一化的画中画大小、位置和轮廓。
 * @returns {void} 摄像头无可用画面时忽略当前帧。
 */
export default function drawCamera(ctx: CanvasRenderingContext2D, camera: HTMLVideoElement, options: IOptions): void {
  const {
    videoWidth, videoHeight
  } = camera;

  if (camera.readyState < 2 || !videoWidth || !videoHeight) {
    return;
  }

  const {
    circle, cameraBox: box
  } = options;

  const {
    width, height
  } = ctx.canvas;

  const w = width * box.width;

  const h = height * box.height;

  const x = box.x * width;

  const y = box.y * height;

  const diameter = Math.min(w, h);

  if (diameter <= 0) {
    return;
  }

  const scale = circle ? diameter / Math.min(videoWidth, videoHeight) : Math.max(w / videoWidth, h / videoHeight);

  const sw = (circle ? diameter : w) / scale;

  const sh = (circle ? diameter : h) / scale;

  ctx.save();
  ctx.beginPath();

  if (circle) {
    ctx.arc(x + w / 2, y + h / 2, diameter / 2, 0, Math.PI * 2);
  } else {
    ctx.rect(x, y, w, h);
  }

  ctx.clip();
  ctx.drawImage(camera, (videoWidth - sw) / 2, (videoHeight - sh) / 2, sw, sh, x + (w - sw * scale) / 2, y + (h - sh * scale) / 2, sw * scale, sh * scale);
  ctx.restore();
}
