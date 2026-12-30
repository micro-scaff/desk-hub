/**
 * 单个文件的目标名称及可选的命名或文件冲突原因。
 */
interface IRenameRow {
  next: string;
  issue?: string;
}

export type { IRenameRow as default };
