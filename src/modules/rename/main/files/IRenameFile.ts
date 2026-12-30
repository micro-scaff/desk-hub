/**
 * 主进程记录的本地文件路径与身份标识，用于在提交和撤销时识别被替换的文件。
 */
interface IRenameFile {
  path: string;
  identity: string;
}

export type { IRenameFile as default };
