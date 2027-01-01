/** 按搜索词生成便签卡片需要的摘要及显示顺序。 */
import type {
  INote
} from "../types";
import noteExcerpt from "./noteExcerpt";

/**
 * 排除搜索不匹配项，按最近修改时间降序排列，不改动存档顺序。
 * @param items 最新便签列表。
 * @param keyword 已经去除两端空白并转小写的搜索词。
 * @returns 带有展示摘要的便签列表。
 */
export default function noteCards(items: INote[], keyword: string): {
  item: INote;
  text: string;
}[] {
  return items.map(item => {
    return {
      item,
      text: noteExcerpt(item.text, keyword)
    };
  }).filter(card => {
    return card.text;
  }).toSorted((a, b) => {
    return b.item.modified - a.item.modified;
  });
}
