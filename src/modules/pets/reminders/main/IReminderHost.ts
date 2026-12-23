import type {
  BrowserWindow
} from "electron";

import type {
  TCareAction,
  TPetKind
} from "../../types";
import type IDueItem from "../domain/IDueItem";

/**
 * 应用宿主提供的窗口与事项数据，宠物模块不反向读取其他工具存档。
 */
interface IReminderHost {
  main: BrowserWindow;
  desktop: () => BrowserWindow | undefined;
  enabled: () => Record<"tasks" | "calendar" | "pets", boolean>;
  items: Record<IDueItem["type"], IDueItem[]>;
  care: (kind: TPetKind, action: TCareAction | "missedFeed") => void;
  open: (item: IDueItem) => void;
}

export type { IReminderHost as default };
