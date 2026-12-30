import type IPinCard from "./IPinCard";

/**
 * 新贴图的输入来源，可直接携带图片字节或卡片，也可请求读取网址或剪贴板。
 */
type TPinSource =
  | IPinCard
  | {
    kind: "image";
    bytes: Uint8Array;
  }
  | {
    kind: "url";
    url: string;
  }
  | { kind: "clipboard" };

export type { TPinSource as default };
