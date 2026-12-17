/** 仅保存在本机的截图保存与历史设置。 */
interface IOutputSettings {
  directory: string;
  automatic: ("copy" | "pin" | "extract")[];
  disk: boolean;
  days: number;
  listary: boolean;
}

export type { IOutputSettings as default };
