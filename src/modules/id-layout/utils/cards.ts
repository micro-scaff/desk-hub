import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";
import type {
  IAsset
} from "@/shared/utils/image";

/**
 * 按每英寸 300 像素生成 A4 页面，正反面各预留 85.6 × 54 毫米的区域。
 * @param items 按正面、背面排列的证件图片，竖图会先自动转向。
 * @param purpose 叠加在每一面的用途说明，空白时跳过。
 * @param signal 在解码后检查排版任务是否已取消。
 * @returns 可按实际尺寸打印的整页画布。
 */
export default async function cards(items: IAsset[], purpose: string, signal: AbortSignal): Promise<HTMLCanvasElement> {
  const units = 300 / 25.4;

  const canvas = createSurface(Math.round(210 * units), Math.round(297 * units), "#ffffff");

  const context = getCanvasContext(canvas);

  const width = 85.6 * units;

  const height = 54 * units;

  context.imageSmoothingQuality = "high";

  for (const [
    index,
    item
  ] of items.entries()) {
    // eslint-disable-next-line no-await-in-loop -- 每面单独读取，先释放正面的位图再读取背面。
    const image = await createImageBitmap(item.blob);

    try {
      signal.throwIfAborted();
      context.save();
      context.translate(canvas.width / 2, canvas.height / 2 + (index === 0 ? -1 : 1) * 40 * units);
      const turns = (item.turns ?? 0) + (image.height > image.width ? 1 : 0);

      const scale = Math.min(width / (turns % 2 ? image.height : image.width), height / (turns % 2 ? image.width : image.height));

      context.rotate((Math.PI / 2) * turns);
      context.drawImage(image, (-image.width * scale) / 2, (-image.height * scale) / 2, image.width * scale, image.height * scale);
      context.restore();

      if (purpose.trim()) {
        context.save();
        context.translate(canvas.width / 2, canvas.height / 2 + (index === 0 ? -1 : 1) * 40 * units);
        context.rotate(-Math.PI / 10);
        context.font = "600 60px system-ui, sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillStyle = "rgba(72,45,112,0.42)";
        context.fillText(purpose.trim(), 0, 0, width * 0.9);
        context.restore();
      }
    } finally {
      image.close();
    }
  }

  return canvas;
}
