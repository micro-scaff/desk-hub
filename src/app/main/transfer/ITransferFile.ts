/** 一次原子替换中的目标路径和文本或二进制文件内容。 */
interface ITransferFile {
  path: string;
  content: string | Uint8Array;
}

export type { ITransferFile as default };
