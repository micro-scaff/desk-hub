/**
 * 一次原子替换中的目标路径和文本或二进制文件内容。
 */
interface ITransferFile {
  path: string;
  content: string | Uint8Array;

  /**
   * 仅允许创建新资源，目标已存在时中止本批提交。
   */
  exclusive?: boolean;
}

export type { ITransferFile as default };
