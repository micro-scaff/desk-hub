/** 本地文件、剪贴板与截图都用二进制数据传递图片，无需暴露源文件路径。 */
interface IImageInput {
  turns?: number;
  blob: Blob;
  name: string;
}

export type { IImageInput as default };
