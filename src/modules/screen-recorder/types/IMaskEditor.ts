/**
 * 定义预览画面与隐私遮挡设置面板的编辑接口。
 */
import type {
  RefObject,
  SyntheticEvent
} from "react";

import type IMask from "./IMask";
import type IOptions from "./IOptions";

/**
 * 选中索引从零开始，尚未创建遮挡时为负一，样式仅作用于下一个新建区域。
 */
interface IMaskEditor {
  active: boolean;
  triggerRef: RefObject<HTMLButtonElement | null>;
  size?: IOptions["maskSource"];
  load: (event: SyntheticEvent<HTMLImageElement>) => void;
  toggle: () => void;
  masks: IMask[];
  selected: number;
  select: (index: number) => void;
  current?: IMask;
  style: Pick<IMask, "effect" | "color" | "strength">;
  update: (patch: Partial<IMask>) => void;
  add: () => void;
  remove: (target: number) => void;
}

export default IMaskEditor;
