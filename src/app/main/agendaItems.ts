import isAppointment from "@/modules/calendar/services/isAppointment";
import type IDueItem from "@/modules/pets/reminders/domain/IDueItem";
import parseTasks from "@/modules/tasks/utils/parseTasks";

/**
 * 由应用层把两个工具的存档转换为最小提醒记录，不传递正文、图片等信息。
 * @param type 来源工具。
 * @param value 已写入的存档。
 * @returns 有明确到期时间的有效提醒。
 */
export default function agendaItems(type: IDueItem["type"], value: unknown): IDueItem[] {
  if (type === "tasks") {
    return parseTasks(value).filter(item => {
      return !item.done && item.due;
    }).map(item => {
      return {
        type,
        id: item.id,
        at: Date.parse(item.due),
        title: item.title
      };
    });
  }

  if (!Array.isArray(value) || !value.every(isAppointment)) {
    return [];
  }

  return value.filter(item => {
    return item.time;
  }).map(item => {
    return {
      type,
      id: item.id,
      at: Date.parse(`${item.date}T${item.time}:00+08:00`),
      title: item.title
    };
  });
}
