import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";

/**
 * 按每英寸 300 像素在六寸相纸上平铺照片，预留边距和裁剪间隔。
 * @param photo 已按目标尺寸裁好并合成底色的单张照片。
 * @returns 带裁剪边框的 1800 × 1200 像素画布。
 */
export default function printSheet(photo: HTMLCanvasElement): HTMLCanvasElement {
  const {
    width, height
  } = photo;

  const gap = 24;

  const cols = Math.floor((1800 - gap) / (width + gap));

  const rows = Math.floor((1200 - gap) / (height + gap));

  if (!cols || !rows) {
    throw new Error("当前照片超过 6 寸相纸可用区域，请缩小尺寸或改用单张导出。");
  }

  const startX = Math.floor((1800 - cols * width - (cols - 1) * gap) / 2);

  const startY = Math.floor((1200 - rows * height - (rows - 1) * gap) / 2);

  const canvas = createSurface(1800, 1200, "#ffffff");

  const context = getCanvasContext(canvas);

  context.strokeStyle = "#bbbbbb";

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const left = startX + x * (width + gap);

      const top = startY + y * (height + gap);

      context.strokeRect(left - 0.5, top - 0.5, width + 1, height + 1);
      context.drawImage(photo, left, top);
    }
  }

  return canvas;
}
