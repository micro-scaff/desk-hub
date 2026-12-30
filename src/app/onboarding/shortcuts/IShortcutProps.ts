import type {
  ISettings
} from "@/settings/schema";

/**
 * 引导和侧栏共享的快捷键配置与运行状态。
 * @property prefs 当前用户设置。
 * @property available 全局截图快捷键是否成功注册。
 * @property alternateSearch 搜索是否为避开截图快捷键而加用 Shift。
 */
interface IShortcutProps {
  prefs: ISettings;
  available: boolean;
  alternateSearch: boolean;
}

export type { IShortcutProps as default };
