import type IAppointment from "./IAppointment";

/** 操作类型只用于控制编辑流程，保存时仅写入日程本身。 */
interface IEditor {
  action: "create" | "edit" | "delete";
  item: IAppointment;
  preview?: boolean;
}

export type { IEditor as default };
