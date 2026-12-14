/** 记录选择时的文件标识，在正式处理和撤销时重新确认指向的仍是同一份文件。 */
interface IRenameFile {
  path: string;
  identity: string;
}

export type { IRenameFile as default };
