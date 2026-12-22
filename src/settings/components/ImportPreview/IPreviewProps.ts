import type {
  IImportPreview,
  TTransferKey
} from "@/shared/contracts/transfer";

/** ImportPreview 的组件参数。 */
interface IPreviewProps {
  file: IImportPreview;
  applying: boolean;
  apply: (keys: TTransferKey[]) => Promise<void>;
  cancel: () => void;
}

export type { IPreviewProps as default };
