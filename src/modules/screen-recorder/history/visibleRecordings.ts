import type {
  IRecording
} from "../types";
import type IHistoryView from "./IHistoryView";
import recordingName from "../recordingName";

function normalize(text: string): string {
  return text.toLowerCase().replaceAll(/[\s./:：-]/gu, "");
}

/**
 * 按媒体类型、文件名或本地日期查找录制，按数值排序，保持原档案顺序不变。
 * @param entries 本地录制列表。
 * @param view 筛选、搜索和排序偏好。
 * @returns 匹配记录的新数组。
 */
export default function visibleRecordings(entries: IRecording[], view: IHistoryView): IRecording[] {
  const {
    filter, query, sort, descending
  } = view;

  const term = normalize(query);

  const audio = filter === "audio";

  const results = entries.filter(item => {
    if (filter !== "all" && item.audioOnly !== audio) {
      return false;
    }

    return !term || normalize(item.name).includes(term) || normalize(recordingName(item.created)).includes(term);
  });

  return results.toSorted((a, b) => {
    return (a[sort] - b[sort]) * (descending ? -1 : 1) || b.created - a.created;
  });
}
