/**
 * 解码图片并检查像素总量和单边尺寸是否适合画板。
 * @param url 待载入的图片地址。
 * @returns 通过尺寸检查的图片元素。
 */
export default async function checkImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();

  image.src = url;
  await image.decode().catch(() => {
    throw new Error("无法打开图片，请检查文件是否损坏。");
  });

  const {
    naturalWidth: width, naturalHeight: height
  } = image;

  if (width * height > 40_000_000 || Math.max(width, height) > 16_384) {
    throw new Error("图片分辨率过高，请先缩小图片。");
  }

  return image;
}
