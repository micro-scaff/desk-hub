import type IScanOptions from "./IScanOptions";

/**
 * 单张照片的扫描参数、裁纸开关和边界识别状态，关闭裁纸时仍保留四角。
 */
interface IScanPage {
  options: IScanOptions;
  crop: boolean;
  checked: boolean;
}

export type { IScanPage as default };
