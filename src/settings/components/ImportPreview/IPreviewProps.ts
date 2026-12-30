import type {
  IImportPreview,
  TTransferKey
} from "@/shared/contracts/transfer";

/**
 * 用户确认迁移前的文件摘要、提交状态及导入和取消操作。
 */
interface IPreviewProps {
  file: IImportPreview;
  applying: boolean;

  /**
   * 仅提交用户在预览中选择的存档类别。
   * @param keys 确认导入的类别标识。
   * @returns 所选存档处理完成的任务。
   */
  apply: (keys: TTransferKey[]) => Promise<void>;

  /**
   * 放弃当前预览并释放导入令牌。
   * @returns {void} 无返回值。
   */
  cancel: () => void;
}

export type { IPreviewProps as default };
