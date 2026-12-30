import canvasBytes from "./canvasBytes";

/**
 * 编码批量导出时生成的一次性画布，成功、失败和取消时都释放像素缓冲区。
 * @param canvas 不再用于预览的临时画布。
 * @param format 图片编码格式。
 * @param signal 当前导出任务的取消信号。
 * @returns 编码后的图片字节。
 */
export default async function encodeTemporaryCanvas(canvas: HTMLCanvasElement, format: "png" | "jpg" = "png", signal?: AbortSignal): Promise<Uint8Array> {
  try {
    signal?.throwIfAborted();
    const bytes = await canvasBytes(canvas, format);

    signal?.throwIfAborted();

    return bytes;
  } finally {
    canvas.width = 0;
  }
}
