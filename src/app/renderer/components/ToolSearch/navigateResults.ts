/**
 * 处理工具搜索框和结果列表之间的键盘操作。
 */
import type {
  KeyboardEvent as KeyEvent
} from "react";

/**
 * 根据实际换行位置导航，兼容分类末尾的单个工具和窄窗口布局。
 * @param items 按界面顺序排列的可聚焦项。
 * @param current 当前获得焦点的元素。
 * @param key 用于移动焦点的按键。
 * @returns 应聚焦的目标元素，无法移动时返回 undefined。
 */
function nextItem(items: HTMLElement[], current: HTMLElement | null, key: string): HTMLElement | undefined {
  if (key === "Home" || key === "End") {
    return key === "Home" ? items.at(0) : items.at(-1);
  }

  const forward = key === "ArrowRight" || key === "ArrowDown";

  if (!current) {
    return forward ? items.at(0) : items.at(-1);
  }

  const index = items.indexOf(current);

  if (key === "ArrowLeft" || key === "ArrowRight") {
    const neighbor = items[index + (forward ? 1 : -1)];

    return neighbor?.offsetTop === current.offsetTop ? neighbor : undefined;
  }

  const lines = new Map<number, HTMLElement[]>();

  for (const item of items) {
    const top = item.offsetTop;

    const line = lines.get(top) ?? [];

    line.push(item);
    lines.set(top, line);
  }

  const rows = [
    ...lines.values()
  ];

  const start = rows.findIndex(row => {
    return row.includes(current);
  });

  const next = rows[(start + (forward ? 1 : -1) + rows.length) % rows.length];

  return next[rows[start].indexOf(current)] ?? next[0];
}

/**
 * 工具名和星标均可独立操作，浏览时保持在同一类按钮上。
 * @param event 工具搜索结果区域收到的键盘事件。
 * @returns {void} 无返回值。
 */
export default function navigateResults(event: KeyEvent<HTMLDialogElement>): void {
  const {
    target, currentTarget, key
  } = event;

  if (event.defaultPrevented || event.nativeEvent.isComposing || event.metaKey || event.ctrlKey || event.altKey) {
    return;
  }

  const input = target instanceof HTMLInputElement;

  if (key === "Enter" && input) {
    event.preventDefault();
    currentTarget.querySelector<HTMLButtonElement>("[data-open]")?.click();

    return;
  }

  const vertical = key === "ArrowUp" || key === "ArrowDown";

  const browsing = [
    "ArrowLeft",
    "ArrowRight",
    "Home",
    "End"
  ].includes(key);

  if (!(target instanceof HTMLElement) || (!vertical && (!browsing || input))) {
    return;
  }

  const row = target.closest<HTMLElement>("[data-row]");

  if (!row && !input) {
    return;
  }

  const items = [
    ...currentTarget.querySelectorAll<HTMLElement>("[data-row]")
  ];

  const item = nextItem(items, row, key);

  if (!item) {
    return;
  }

  const button = item.querySelector<HTMLButtonElement>(target.matches("[data-star]") ? "[data-star]" : "[data-open]");

  event.preventDefault();
  button?.focus({
    preventScroll: true
  });
  button?.scrollIntoView({
    block: "nearest"
  });
}
