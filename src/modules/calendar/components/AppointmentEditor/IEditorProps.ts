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
  cancel: () => void;
  save: (item: IAppointment) => Promise<void>;
}

export type { IEditorProps as default };
