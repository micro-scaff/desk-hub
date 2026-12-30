/**
 * 贴图窗口的缩放比例、透明度和置顶状态，保存或复制原图时不应用窗口外观。
 */
interface IPinView {
  scale: number;
  opacity: number;
  pinned: boolean;
}

export type { IPinView as default };
