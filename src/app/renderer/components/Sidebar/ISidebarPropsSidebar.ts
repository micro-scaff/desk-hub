import type {
  ISettings
} from "@/settings/schema";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

/**
 * 侧栏所需的工具配置、导航、引导重播和面板控制参数。
 */
interface ISidebarProps {
  visible: TToolId[];
  prefs: ISettings;
  alternateSearch: boolean;
  update: boolean;
  page: TPage;
  navigate: (page: TPage, section?: "tools") => void;
  onReplay: () => void;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
}

export type { ISidebarProps as default };
