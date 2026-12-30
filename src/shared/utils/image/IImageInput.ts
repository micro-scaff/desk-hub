/**
 * 来自本地文件、剪贴板或截图的图片内容、显示名称和可选旋转方向。
 */
interface IImageInput {
  turns?: number;
  blob: Blob;
  name: string;
}

export type { IImageInput as default };
