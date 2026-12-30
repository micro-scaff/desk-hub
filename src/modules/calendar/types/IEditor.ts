import type IAppointment from "./IAppointment";

/**
 * 日程编辑草稿，记录操作类型、目标日程和初始预览状态。
 */
interface IEditor {
  action: "create" | "edit" | "delete";
  item: IAppointment;
  preview?: boolean;
}

export type { IEditor as default };
