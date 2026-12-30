import {
  canvasBytes,
  createSurface
} from "@/shared/utils/image";

/**
 * 生成白板底图，编码后释放临时画布。
 * @param width 画布宽度，单位为像素。
 * @param height 画布高度，单位为像素。
 * @param color 白板底色，省略时保持透明。
 * @returns 可直接交给编辑器的 PNG 文件。
 */
export default async function createWhiteboard(width: number, height: number, color?: string): Promise<Blob> {
  const canvas = createSurface(width, height, color);

  try {
    const data = await canvasBytes(canvas);

    return new Blob([
      new Uint8Array(data)
    ], {
      type: "image/png"
    });
  } finally {
    canvas.width = 0;
  }
}
