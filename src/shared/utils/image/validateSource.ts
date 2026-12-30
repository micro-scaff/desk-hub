/**
 * 检查图片声明的媒体类型是否属于支持的 PNG、JPEG 或 WebP 格式。
 * @param image 待导入的原图、水印或遮挡素材。
 * @returns {void} 格式不受支持时抛出错误。
 */
export default function validateSource(image: Blob): void {
  if (!(/^image\/(?:png|jpe?g|webp)$/i).test(image.type)) {
    throw new Error("请选择 PNG、JPG 或 WebP 图片。");
  }
}
