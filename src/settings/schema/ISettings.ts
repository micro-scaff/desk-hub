/**
 * 定义应用设置存档及主窗口与浮层共享的偏好。
 */
import type IPreferences from "@/shared/contracts/capture/IPreferences";
import type {
  defaultAppearance
} from "@/theme/defaults";
import type {
  TToolId
} from "@/shared/contracts/tools";

import type selectionDefaults from "./selectionDefaults";

/**
 * 主进程保存的完整设置，渲染进程通过预加载接口接收同一份结构。
 */
interface ISettings {
  annotation?: IPreferences;
  appearance: typeof defaultAppearance;
  autoCheckUpdates: boolean;
  closeToTray: boolean;
  shortcut: string;
  refreshShortcut: string;
  selectionKeys: typeof selectionDefaults;
  enabled: Record<TToolId, boolean>;
  favorites: TToolId[];
}

export type { ISettings as default };
