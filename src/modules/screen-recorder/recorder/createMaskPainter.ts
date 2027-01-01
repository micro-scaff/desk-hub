/**
 * 为预览和视频帧准备相同的遮挡效果，缩略画布在每次录制中复用。
 */
import {
  clamp
} from "@/shared/utils/geometry";
import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";
import {
  isHex
} from "@/theme/defaults";

import type {
  IMask
} from "../types";

interface IEffect {
  box: IMask;
  strength: number;
  sample: CanvasRenderingContext2D;
}

/**
 * 按画面的短边换算采样块大小，限制最小像素块以免小窗或缩略图退化为原画。
 * @param box 当前遮挡的像素矩形。
 * @param scale 相对短边 1080 像素的画面缩放比例。
 * @returns 供后续帧复用的局部采样画布，分配失败时改用纯黑遮挡。
 */
function prepare(box: IMask, scale: number): IEffect | undefined {
  const value = box.strength ?? 5;

  const strength = Number.isFinite(value) ? clamp(Math.round(value), 1, 10) : 5;

  const block = Math.max(2, (strength + 1) * (box.effect === "blur" ? 2 : 4) * scale);

  const width = Math.max(1, Math.round(box.width / block));

  const height = Math.max(1, Math.round(box.height / block));

  if (width === box.width && height === box.height) {
    return;
  }

  try {
    const sample = getCanvasContext(createSurface(width, height), {
      alpha: false
    });

    if (box.effect === "blur" && !("filter" in sample)) {
      return;
    }

    sample.imageSmoothingQuality = "high";

    return {
      box,
      strength,
      sample
    };
  } catch {

    // 局部画布创建失败时，调用方会把该区域加入不透明遮挡列表。
  }
}

/**
 * 只采样遮挡框内的像素，模糊限制在小画布内，避免效果延伸到框外。
 * @param ctx 此帧的合成上下文。
 * @param effect 单个遮挡的样式与采样画布。
 * @returns {void} 出现绘制错误时覆盖为纯黑色。
 */
function draw(ctx: CanvasRenderingContext2D, effect: IEffect): void {
  const {
    box, sample
  } = effect;

  const {
    x, y, width, height
  } = box;

  const {
    canvas
  } = sample;

  const blur = box.effect === "blur";

  ctx.fillStyle = "#000";

  try {
    sample.drawImage(ctx.canvas, x, y, width, height, 0, 0, canvas.width, canvas.height);

    // 先盖住原始像素，避免采样画布丢失或浏览器跳过绘制时原图露出。
    ctx.fillRect(x, y, width, height);

    if (sample.isContextLost?.()) {
      return;
    }

    if (blur) {
      sample.filter = "blur(1px)";
      sample.drawImage(canvas, 0, 0);
      sample.filter = "none";
    }

    ctx.imageSmoothingEnabled = blur;
    ctx.drawImage(canvas, x, y, width, height);
  } catch {
    ctx.fillRect(x, y, width, height);
  }
}

/**
 * 锁定每个遮挡的尺寸和样式。先覆盖纯色区域再处理特效，防止特效取到纯色框下方的内容。
 * @param masks 已转换为整数像素的遮挡列表，未设置样式时沿用黑色。
 * @param width 画布总宽度，单位为像素。
 * @param height 画布总高度，单位为像素。
 * @returns 可在同尺寸的预览或录制画布上重复调用的遮挡绘制函数。
 */
export default function createMaskPainter(masks: IMask[], width: number, height: number): (ctx: CanvasRenderingContext2D) => void {
  const solids: IMask[] = [];

  const effects: IEffect[] = [];

  const scale = Math.min(width, height) / 1080;

  for (const mask of masks) {
    if (mask.effect === "mosaic" || mask.effect === "blur") {
      const effect = prepare({
        ...mask
      }, scale);

      if (effect) {
        effects.push(effect);

        continue;
      }
    }

    const valid = (mask.effect ?? "solid") === "solid" && mask.color && isHex(mask.color);

    solids.push({
      ...mask,
      color: valid ? mask.color : "#000"
    });
  }

  effects.sort((a, b) => {
    return b.strength - a.strength;
  });

  /**
   * 绘制全部不透明色块，重叠处保留较晚添加的色块。
   * @param ctx 合成画布上下文。
   * @returns {void} 无返回值。
   */
  function fill(ctx: CanvasRenderingContext2D): void {
    for (const box of solids) {
      ctx.fillStyle = box.color ?? "#000";
      ctx.fillRect(box.x, box.y, box.width, box.height);
    }
  }

  return ctx => {
    ctx.globalAlpha = 1;
    fill(ctx);

    if (effects.length > 0) {
      ctx.save();

      for (const effect of effects) {
        draw(ctx, effect);
      }

      ctx.restore();
      fill(ctx);
    }
  };
}
