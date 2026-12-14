import type {
  TDrawingTool
} from "../utils/drawing";

/** 编辑器保存当前工具和色值，工具栏与选择器通过回调更新。 */
interface IToolPickerProps {
  tool: TDrawingTool;
  setTool: (tool: TDrawingTool) => void;
  color: string;
  setNotice: (message: string) => void;
  setColor: (color: string) => void;
}

export type { IToolPickerProps as default };
