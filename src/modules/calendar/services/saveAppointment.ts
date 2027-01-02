/** 按日程编辑动作校验并保存完整列表。 */
import type {
  IAppointment,
  IEditor
} from "../types";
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
    throw new Error("日程标题、内容或编号有误，请检查后重试。");
  }

  if (action !== "delete") {
    const saved: IAppointment = {
      id: item.id,
      date: item.date,
      time: item.time,
      title: item.title.trim()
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
