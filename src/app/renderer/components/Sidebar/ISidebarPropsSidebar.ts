import type {
  ISettings
} from "@/settings/schema";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

/** Sidebar 的组件参数。 */
interface ISidebarProps {
  visible: TToolId[];
  prefs: ISettings;
  alternateSearch: boolean;
  update: boolean;
  page: TPage;
  navigate: (page: TPage, section?: "tools") => void;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
}

export type { ISidebarProps as default };
