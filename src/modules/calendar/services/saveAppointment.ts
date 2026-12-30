import type {
  IAppointment,
  IEditor
} from "../types";
import {
  titleLimit
} from "../utils";
import isAppointment from "./isAppointment";

/**
 * 按操作类型核对日程编号并保存新列表，失败时保留原列表。
 * @param appointments 编辑前的日程列表。
 * @param editor 包含新增、修改或删除操作及目标日程的草稿。
 * @returns 成功写入后的完整日程列表。
 */
export default async function saveAppointment(appointments: IAppointment[], editor: IEditor): Promise<IAppointment[]> {
  const {
    action, item
  } = editor;

  const next = appointments.filter(entry => {
    return entry.id !== item.id;
  });

  // 新建时编号必须未被使用，修改或删除时必须恰好匹配一条记录。
  const expectedMatches = action === "create" ? 0 : 1;

  if (!isAppointment(item) || appointments.length - next.length !== expectedMatches) {
    throw new Error("日程内容或编号有误，请重新加载。");
  }

  if (action !== "delete") {

    // 只限制新写入的标题，旧存档中超长或空白的记录仍能读取、修正和删除。
    const title = item.title.trim();

    if (!title || title.length > titleLimit) {
      throw new Error(`日程标题不能为空，且不能超过 ${titleLimit} 个字符。`);
    }

    const saved: IAppointment = {
      id: item.id,
      date: item.date,
      time: item.time,
      title
    };

    // 保留缩进、换行和行尾空格，这些字符在 Markdown 中可能影响排版。
    if (item.subtitle !== undefined) {
      saved.subtitle = item.subtitle;
    }

    next.push(saved);
  }

  await window.deskHub.writeData("calendar", next);

  return next;
}
