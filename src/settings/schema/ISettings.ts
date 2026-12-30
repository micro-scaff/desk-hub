import type IPreferences from "@/shared/contracts/capture/IPreferences";
import type {
  defaultAppearance
} from "@/theme/defaults";
import type {
  TToolId
} from "@/shared/contracts/tools";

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
  enabled: Record<TToolId, boolean>;
  favorites: TToolId[];
}

export type { ISettings as default };
