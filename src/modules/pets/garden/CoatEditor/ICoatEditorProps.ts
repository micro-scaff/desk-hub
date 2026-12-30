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
  change: (parameters: ICoat) => void;
}

export type { ICoatEditorProps as default };
