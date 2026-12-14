import type {
  IAppointment,
  IEditor
} from "../types";
import isAppointment from "./isAppointment";

/** 基于原列表生成新列表，写入成功后再交给页面更新，失败时保留原数据。 */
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
    next.push(item);
  }

  await window.deskHub.writeData("calendar", next);

  return next;
}
