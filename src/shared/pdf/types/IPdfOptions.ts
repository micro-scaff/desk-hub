/**
 * 单份 PDF 的选页范围和强制扫描识别开关，供各处理操作独立保存。
 */
interface IPdfOptions {
  range: string;
  scan: boolean;
}

export type { IPdfOptions as default };
