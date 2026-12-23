import type {
  BrowserWindow,
  WebPreferences
} from "electron";

/** 应用统一提供渲染入口与进程隔离配置，宠物模块自行管理透明窗口。 */
interface IPetWindowHost {
  loadWindow: (window: BrowserWindow, view: "pets") => void;
  onQuiet?: (quiet:boolean)=>void;
  openGarden?: () => void;
  webPreferences: WebPreferences;
}

export type { IPetWindowHost as default };
