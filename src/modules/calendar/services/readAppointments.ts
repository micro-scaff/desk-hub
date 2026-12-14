import type {
  IAppointment
} from "../types";
import isAppointment from "./isAppointment";

/** 仅在尚无存档时返回空列表。存档损坏时中止读取，防止下次保存覆盖原数据。 */
export default async function readAppointments(): Promise<IAppointment[]> {
  const saved = await window.deskHub.readData("calendar");

  if (saved == null) {
    return [];
  }

  if (!Array.isArray(saved) || !saved.every(isAppointment)) {
    throw new Error("日程数据格式有误");
  }

  const ids = new Set(saved.map(item => {
    return item.id;
  }));

  if (ids.size !== saved.length) {
    throw new Error("日程编号重复，请检查本地数据。");
  }

  return saved;
}
