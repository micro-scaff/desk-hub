/**
 * 决定证件照尺寸、抠图、底色、构图与输出格式的设置，缩放和偏移均按百分比表示。
 */
interface IPortraitSettings {
  size: string;
  width: number;
  height: number;
  cutout: boolean;
  scale: number;
  x: number;
  y: number;
  format: "jpg" | "png" | "pdf";
  color: string;
}

export type { IPortraitSettings as default };
