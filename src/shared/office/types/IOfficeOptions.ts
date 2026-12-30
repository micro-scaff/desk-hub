/**
 * 文档图片的编码格式、长边像素上限、长图拼接和批量保存方式。
 */
interface IOfficeOptions {
  format: "png" | "jpg";
  edge: number;
  long: boolean;
  folder: boolean;
}

export type { IOfficeOptions as default };
