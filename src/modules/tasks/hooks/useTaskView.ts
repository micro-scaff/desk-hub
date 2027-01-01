/**
 * 在展示时钟更新时复用待办筛选结果，时区改变时同步刷新排序和日期格式。
 */
import {
  useMemo
} from "react";

import i18next from "i18next";

import type ITask from "@/shared/contracts/tasks/ITask";

import taskSelection from "../utils/taskSelection";

/**
 * 本地截止时间与含偏移量的旧记录可以混排。系统时区会影响 Date.parse 的比较结果。
 * @param items 待办列表。
 * @param keyword 已规范化的搜索词。
 * @param filter 完成状态筛选条件。
 * @returns 当前时区的日期格式、匹配计数及排序后的待办列表。
 */
export default function useTaskView(items: ITask[], keyword: string, filter: string): ReturnType<typeof taskSelection> & {
  dateLabel: Intl.DateTimeFormat;
} {
  const {
    timeZone
  } = new Intl.DateTimeFormat().resolvedOptions();

  const language = i18next.language ?? "zh-CN";

  const dateLabel = useMemo(() => {
    return new Intl.DateTimeFormat(language, {
      timeZone,
      month: "long",
      day: "numeric",
      weekday: "long"
    });
  }, [
    language,
    timeZone
  ]);

  return useMemo(() => {
    return {
      ...taskSelection(items, keyword, filter),
      dateLabel
    };
  }, [
    items,
    keyword,
    filter,
    dateLabel
  ]);
}
