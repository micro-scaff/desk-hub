/**
 * 设置页与主窗口之间的数据、导航及工具面板约定。
 */
import type {
  ComponentProps
} from "react";

import type {
  ISettings
} from "./schema";
import type About from "./components/About/About";
import type {
  ToolSettings
} from "./components";

/**
 * 由应用层提供的设置内容及操作。
 */
interface IPreferencesProps {
  prefs: ISettings;
  tools: ComponentProps<typeof ToolSettings>["tools"];
  onBack?: () => void;
  onReplayGuide: () => void;
  release?: ComponentProps<typeof About>["release"];
  initialSection?: "general" | "tools" | "audio";
  audioPanel: React.ReactNode;
  folderSetting: React.ReactNode;
}

export type { IPreferencesProps as default };
