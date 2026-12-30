import type {
  IAppointment
} from "../types";
import isAppointment from "./isAppointment";

/**
 * 读取并校验本机日程，记录损坏或编号重复时中止加载。
 * @returns 已保存的日程列表，首次使用时返回空列表。
 */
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
