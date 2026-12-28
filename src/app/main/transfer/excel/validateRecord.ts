import {
  isAppointment
} from "@/modules/calendar/services";
import {
  validNotes
} from "@/modules/notes/utils";
import {
  parseTasks
} from "@/modules/tasks/utils";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";

/**
 * 使用原工具校验规则及独立的编号集合，拒绝无效或重复的列表记录。
 * @param key 列表类别。
 * @returns 供工作表逐行调用的校验器。
 */
export default function validateRecord(key: TTransferKey): (record: Record<string, unknown>) => void {
  const ids = new Set<unknown>();

  return record => {
    if (key === "settings" || key === "pets") {
      return;
    }

    if (ids.has(record.id)) {
      throw new Error("记录编号重复。");
    }

    ids.add(record.id);

    if (key === "tasks") {
      parseTasks([
        record
      ]);
    }

    if (key === "calendar" && !isAppointment(record)) {
      throw new Error("日程内容、日期或时间无效。");
    }

    if (key === "notes" && !validNotes([
      record
    ])) {
      throw new Error("便签内容、颜色或修改时间无效。");
    }
  };
}
