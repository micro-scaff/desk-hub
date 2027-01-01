/**
 * 将最新摄像头帧居中裁剪到画中画，复用未变化的裁剪结果。
 */
import type IRect from "@/shared/utils/geometry/IRect";

import type {
  IOptions
} from "../types";
import cameraFrames from "./cameraFrames";

/**
 * 按目标宽高比居中裁剪输入画面，圆形画中画使用正方形目标。
 * @param ctx 合成画布或裁剪缓存的绘图上下文。
 * @param camera 当前摄像头视频。
 * @param circle 是否裁剪成圆形。
 * @param area 实际绘制位置和尺寸，单位为像素。
 * @returns {void} 无返回值。
 */
function crop(ctx: CanvasRenderingContext2D, camera: HTMLVideoElement, circle: boolean, area: IRect): void {
  const {
    x, y, width, height
  } = area;

  const {
    videoWidth, videoHeight
  } = camera;

  const scale = Math.max(width / videoWidth, height / videoHeight);

  const sw = width / scale;

  const sh = height / scale;

  if (circle) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height / 2, width / 2, 0, Math.PI * 2);
    ctx.clip();
  }

  ctx.drawImage(camera, (videoWidth - sw) / 2, (videoHeight - sh) / 2, sw, sh, x, y, width, height);

  if (circle) {
    ctx.restore();
  }
}

/**
 * 根据画中画框合成摄像头，无可靠帧通知时直接采样当前画面。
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

  const w = ctx.canvas.width * box.width;

  const h = ctx.canvas.height * box.height;

  const diameter = Math.min(w, h);

  if (diameter <= 0) {
    return;
  }

  const width = circle ? diameter : w;

  const height = circle ? diameter : h;

  const x = box.x * ctx.canvas.width + (w - width) / 2;

  const y = box.y * ctx.canvas.height + (h - height) / 2;

  const frame = cameraFrames.read(camera);

  if (!frame) {
    crop(ctx, camera, circle, {
      x,
      y,
      width,
      height
    });

    return;
  }

  const {
    context
  } = frame;

  const {
    canvas
  } = context;

  if (canvas.width !== Math.ceil(width) || canvas.height !== Math.ceil(height)) {
    canvas.width = Math.ceil(width);
    canvas.height = Math.ceil(height);
    frame.dirty = true;
  }

  if (frame.dirty || frame.circle !== circle || frame.sourceWidth !== videoWidth || frame.sourceHeight !== videoHeight) {
    if (circle) {
      context.clearRect(0, 0, canvas.width, canvas.height);
    }

    crop(context, camera, circle, {
      x: 0,
      y: 0,
      width: canvas.width,
      height: canvas.height
    });
    frame.dirty = false;
    frame.circle = circle;
    frame.sourceWidth = videoWidth;
    frame.sourceHeight = videoHeight;
  }

  ctx.drawImage(canvas, x, y, width, height);
}
