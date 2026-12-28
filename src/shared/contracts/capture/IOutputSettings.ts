/** 仅保存在本机的截图、保存与历史设置。界面接收当前计算出的目录。 */
interface IOutputSettings {
  hideMainWindow: boolean;
  directory: string;
  usingDefault: boolean;
  automatic: ("capture" | "copy" | "pin" | "extract")[];
  disk: boolean;
  days: number;
  listary: boolean;
}

export type { IOutputSettings as default };
