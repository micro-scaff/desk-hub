import type ICoat from "@/shared/avatar/types/ICoat";

import type {
  TPetKind
} from "../../types";

/**
 * 卡通外观编辑器接收的宠物身份、草稿参数和配色更新回调。
 */
interface ICoatEditorProps {
  kind: TPetKind;
  parameters: unknown;

  /**
   * 将编辑后的配色和花纹写回外观草稿。
   * @param parameters 更新后的毛色参数。
   * @returns {void} 无返回值。
   */
  change: (parameters: ICoat) => void;
}

export type { ICoatEditorProps as default };
