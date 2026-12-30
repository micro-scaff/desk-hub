/**
 * 面板不进入页面布局，空间不足时向上展开，并让内容在面板内滚动。
 * @param anchor 触发浮层的按钮。
 * @param panel 待定位的浮层元素。
 * @param alignParent 是否相对按钮的父元素对齐。
 * @returns {void} 无返回值。
 */
export default function positionPanel(anchor: HTMLElement, panel: HTMLElement, alignParent: boolean): void {
  const rect = (alignParent ? anchor.parentElement ?? anchor : anchor).getBoundingClientRect();

  const below = window.innerHeight - rect.bottom - 16;

  const above = rect.top - 16;

  const height = Math.min(panel.scrollHeight + 2, Number(panel.dataset.limit));

  const up = below < height && above > below;

  panel.style.maxHeight = `${Math.min(Number(panel.dataset.limit), Math.max(0, up ? above : below))}px`;
  panel.style.minWidth = `${Math.min(window.innerWidth - 24, rect.width)}px`;
  panel.style.left = `${Math.max(12, Math.min(window.innerWidth - 12 - panel.offsetWidth, rect.left))}px`;
  panel.style.top = `${up ? rect.top - panel.offsetHeight - 6 : rect.bottom + 6}px`;
}
