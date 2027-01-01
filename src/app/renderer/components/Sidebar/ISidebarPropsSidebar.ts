/**
 * 定义主窗口与侧栏之间的导航和收藏接口。
 */
import type {
  useFavorites
} from "@/settings/favorites";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

/**
 * 侧栏所需的工具配置、导航和面板控制参数。
 */
interface ISidebarProps {
  visible: TToolId[];
  favoriteState: ReturnType<typeof useFavorites>;
  alternateSearch: boolean;
  update: boolean;
  page: TPage;

  /**
   * 从侧栏切换工具或打开设置页面。
   * @param page 目标工具或应用页面。
   * @param section 打开设置时传入 tools 可直接定位到工具管理区域。
   * @returns {void} 无返回值。
   */
  navigate: (page: TPage, section?: "tools") => void;
  expanded: boolean;

  /**
   * 控制侧栏的工具搜索面板。
   * @param expanded 为真时展开面板，为假时关闭面板。
   * @returns {void} 无返回值。
   */
  setExpanded: (expanded: boolean) => void;
}

export type { ISidebarProps as default };
