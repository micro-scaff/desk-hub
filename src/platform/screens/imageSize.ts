import type IScreenImage from "./IScreenImage";

/**
 * 取屏缩略图可能比申报尺寸差 1 px，选区校验以送至画布的位图为准。
 * @param image 取屏返回的原图。
 * @returns 位图头中记录的物理像素尺寸。
 */
export default function imageSize(image: IScreenImage): Electron.Size {
  const {
    bytes, mime
  } = image;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  return mime === "image/bmp" ? {
    width: view.getInt32(18, true),
    height: Math.abs(view.getInt32(22, true))
  } : {
    width: view.getUint32(16),
    height: view.getUint32(20)
  };
}
