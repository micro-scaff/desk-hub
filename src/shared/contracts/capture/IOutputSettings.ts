/**
 * 仅保存在本机的截图、保存与历史设置。界面接收当前计算出的目录。
 * @property detectWindows 普通截图是否自动识别当前桌面的窗口。
 * @property keepDesktopPets 普通和滚动截图是否保留当前可见的桌面宠物。
 */
interface IOutputSettings {
  hideMainWindow: boolean;
  keepDesktopPets: boolean;
  directory: string;
  usingDefault: boolean;
  automatic: ("capture" | "copy" | "pin" | "extract")[];
  disk: boolean;
  days: number;
  detectWindows: boolean;
  listary: boolean;
}

export type { IOutputSettings as default };
