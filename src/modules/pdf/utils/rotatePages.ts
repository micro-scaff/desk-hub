import nextTurns from "@/shared/utils/image/nextTurns";
import type {
  IQueueItem
} from "@/shared/pdf/types";

/**
 * 按源文件页码记录额外旋转量，移除已复位的页。
 * @param item 待修改的队列条目。
 * @param pages 已校验并去重、从 1 开始的源页码。
 * @param step 左旋为负一，右旋为一，复位为零。
 * @returns 更新后的条目，原文件保持不变。
 */
export default function rotatePages(item: IQueueItem, pages: number[], step: number): IQueueItem {
  const pageTurns = {
    ...item.pageTurns
  };

  for (const page of pages) {
    const turns = nextTurns(pageTurns[page], step);

    if (turns) {
      pageTurns[page] = turns;
    } else {
      Reflect.deleteProperty(pageTurns, page);
    }
  }

  return {
    ...item,
    pageTurns
  };
}
