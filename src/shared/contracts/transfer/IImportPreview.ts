import type {
  TToolId
} from "../tools";
import type TTransferKey from "./TTransferKey";

/**
 * 预览仅含统计和一次性令牌，文件路径与原始存档均留在主进程。
 */
interface IImportPreview {
  token: string;
  name: string;
  shortcutKept: boolean;
  disabledTools?: TToolId[];
  items: {
    key: TTransferKey;
    missing?: boolean;
    images?: number;
    total: number;
    added: number;
    updated: number;
  }[];
}

export type { IImportPreview as default };
