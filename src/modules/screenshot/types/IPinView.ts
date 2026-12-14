/** 窗口缩放、透明度、置顶互不影响，保存和复制始终使用原图。 */
interface IPinView {
  scale: number;
  opacity: number;
  pinned: boolean;
}

export type { IPinView as default };
