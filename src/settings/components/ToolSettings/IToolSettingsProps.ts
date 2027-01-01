/**
 * 约定工具管理使用的导航、收藏与设置保存接口。
 */
import type {
  LucideIcon
} from "lucide-react";

import type {
  TToolId
} from "@/shared/contracts/tools";

import type {
  useFavorites
} from "../../favorites";
import type {
  ISettings
} from "../../schema";

/**
 * 主窗口提供打开工具和管理收藏的能力，启停沿用设置页的保存流程。
 */
interface IToolSettingsProps {
  tools: {
    favoriteState: ReturnType<typeof useFavorites>;
    visible: TToolId[];
    icons: Record<TToolId, LucideIcon>;
    open: (id: TToolId) => void;
  };
  enabled: ISettings["enabled"];
  busy: boolean;
  onChange: (value: Pick<ISettings, "enabled">) => Promise<boolean>;
}

export type { IToolSettingsProps as default };
