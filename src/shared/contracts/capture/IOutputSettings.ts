/** 目录、程序和执行参数只保存在本机。 */
interface IOutputSettings {
  directory: string;
  application: string;
  args: string[];
  automatic: ("copy" | "pin" | "extract")[];
  disk: boolean;
  days: number;
  listary: boolean;
}

export type { IOutputSettings as default };
