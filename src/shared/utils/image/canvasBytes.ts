/**
 * 将画布编码为图片，默认使用无损 PNG 保留透明区域。
 * @param canvas 要编码的画布，完成后仍可继续预览。
 * @param format 目标图片格式，选择 JPG 时使用有损编码。
 * @returns 编码后的图片字节。
 */
export default function canvasBytes(canvas: HTMLCanvasElement, format: "png" | "jpg" = "png"): Promise<Uint8Array> {
  return new Promise<Uint8Array>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (!blob) {
        return reject(new Error("图片编码失败。"));
      }

      blob.arrayBuffer().then(buffer => {
        return resolve(new Uint8Array(buffer));
      }, reject);
    }, format === "png" ? "image/png" : "image/jpeg", 0.96);
  });
}
