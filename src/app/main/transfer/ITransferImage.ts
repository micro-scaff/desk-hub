/**
 * 随 Excel 携带的 Markdown 原图及实际引用它的数据类别。
 */
interface ITransferImage {
  path: string;
  data: Uint8Array;
  keys: ("tasks" | "calendar" | "notes")[];
}

export type { ITransferImage as default };
