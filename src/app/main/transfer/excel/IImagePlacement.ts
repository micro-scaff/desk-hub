import type {
  TTransferKey
} from "@/shared/contracts/transfer";

/**
 * 原图在对应业务记录中的工作表、行号和资源路径。
 */
interface IImagePlacement {
  key: TTransferKey;
  row: number;
  path: string;
}

export type { IImagePlacement as default };
