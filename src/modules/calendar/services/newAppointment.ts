import type {
  IEditor
} from "../types";

/** 创建草稿时分配唯一编号，重试保存会沿用同一个编号。 */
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
