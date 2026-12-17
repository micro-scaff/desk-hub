/** 仅保存在本机的截图保存与历史设置。界面接收当前计算出的目录。 */
interface IOutputSettings {
  directory: string;
  usingDefault: boolean;
  automatic: ("copy" | "pin" | "extract")[];
  disk: boolean;
  days: number;
  listary: boolean;
}

export type { IOutputSettings as default };
