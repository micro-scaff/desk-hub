import drawOriented from "./drawOriented";
import getCanvasContext from "./getCanvasContext";

/**
 * 解码图片并校验分辨率，在绘制完成或出错时关闭临时位图。
 * @param blob 待解码的图片数据。
 * @param turns 在解码方向基础上追加的顺时针直角数。
 * @returns 按最终方向确定宽高并绘制完成的画布。
 */
export default async function decodeImage(blob: Blob, turns = 0): Promise<HTMLCanvasElement> {
  const image = await createImageBitmap(blob).catch(() => {
    throw new Error("无法打开图片，请使用 PNG、JPEG 或 WebP 文件。");
  });

  try {
    if (image.width * image.height > 40_000_000 || Math.max(image.width, image.height) > 16_384) {
      throw new Error("图片分辨率过高，请先缩小图片。");
    }

    const canvas = document.createElement("canvas");

    canvas.width = turns % 2 ? image.height : image.width;
    canvas.height = turns % 2 ? image.width : image.height;
    const context = getCanvasContext(canvas);

    drawOriented(context, image, {
      x: 0,
      y: 0,
      width: canvas.width,
      height: canvas.height
    }, turns);

    return canvas;
  } finally {
    image.close();
  }
}
