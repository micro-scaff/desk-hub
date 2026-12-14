/** 默认用无损 PNG 保留透明度，用户选择 JPG 时才进行有损编码。 */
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
