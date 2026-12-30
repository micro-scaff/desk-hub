/**
 * 从截图中成功解码的单个条码或二维码的格式与文本。
 */
interface ICodeResult {
  format: string;
  text: string;
}

export type { ICodeResult as default };
