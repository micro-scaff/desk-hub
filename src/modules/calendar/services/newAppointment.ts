import type {
  IEditor
} from "../types";

/**
 * 为新日程创建带唯一编号的草稿，保存重试时沿用该编号。
 * @param date 新日程所在的公历日期。
 * @returns 标题留空、默认为全天的新建草稿。
 */
export default function newAppointment(date: string): IEditor {
  return {
    action: "create",
    item: {
      id: crypto.randomUUID(),
      date,
      title: "",
      time: ""
    }
  };
}
