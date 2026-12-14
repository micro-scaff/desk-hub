/** 四个独立入口共用双栏编辑区，每个页面单独保留输入和选项。 */
type TTextMode = "text-clean" | "text-extract" | "text-mask" | "id-check";

export type { TTextMode as default };
