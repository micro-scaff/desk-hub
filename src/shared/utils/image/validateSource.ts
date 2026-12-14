/** 待编辑的原图、图片水印和遮挡素材使用相同的文件格式范围。 */
export default function validateSource(image: Blob): void {
  if (!(/^image\/(?:png|jpe?g|webp)$/i).test(image.type)) {
    throw new Error("请选择 PNG、JPG 或 WebP 图片。");
  }
}
