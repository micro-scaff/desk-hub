/**
 * 贴图卡片的内容类型与显示文字，支持文本、文件信息和颜色值。
 */
interface IPinCard {
  kind: "text" | "file" | "color";
  text: string;
}

export type { IPinCard as default };
