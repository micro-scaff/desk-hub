/**
 * 声明使用引导展示截图快捷键所需的配置。
 */
import type {
  ISettings
} from "@/settings/schema";

/**
 * 引导使用的快捷键配置与运行状态。
 * @property prefs 当前用户设置。
 * @property available 全局截图快捷键是否成功注册。
 */
interface IShortcutProps {
  prefs: ISettings;
  available: boolean;
}

export type { IShortcutProps as default };
