import type {
  IAppointment,
  IEditor
} from "../../types";

/**
 * 日程编辑器的初始记录、提交状态及保存和取消操作。
 */
interface IEditorProps {
  editor: IEditor;
  saving: boolean;

  /**
   * 放弃当前日程草稿或取消删除并关闭编辑器。
   * @returns {void} 无返回值。
   */
  cancel: () => void;

  /**
   * 按当前编辑动作新增、修改或删除日程。
   * @param item 待保存的日程草稿或已确认删除的记录。
   * @returns {Promise<void>} 提交处理完成后结束，写入失败时由编辑器提示重试。
   */
  save: (item: IAppointment) => Promise<void>;
}

export type { IEditorProps as default };
