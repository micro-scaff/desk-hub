import getCanvasContext from "./getCanvasContext";

/** 在创建第二份像素缓冲区前检查分辨率，并在绘制完成或出错时释放位图。 */
export default async function decodeImage(blob: Blob): Promise<HTMLCanvasElement> {
  const image = await createImageBitmap(blob).catch(() => {
    throw new Error("无法打开图片，请使用 PNG、JPEG 或 WebP 文件。");
  });

  try {
    if (image.width * image.height > 40_000_000 || Math.max(image.width, image.height) > 16_384) {
      throw new Error("图片分辨率过高，请先缩小图片。");
    }

    const canvas = document.createElement("canvas");

    canvas.width = image.width;
    canvas.height = image.height;
    const context = getCanvasContext(canvas);

    context.drawImage(image, 0, 0);

    return canvas;
  } finally {
    image.close();
  }
}
