/**
 * 从启用状态和收藏顺序推导侧栏的可见入口。
 */
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

interface IState {
  home?: TToolId;
  shortcuts: TToolId[];
  searchCurrent: boolean;
}

/**
 * 首页遵循工具注册顺序。停用只影响显示，收藏位置保留到下次启用。
 * @param visible 按注册顺序排列的已启用工具。
 * @param favorites 包含停用工具的完整收藏顺序。
 * @param page 当前页面。
 * @returns 首页入口、可见收藏及当前工具是否由搜索入口代表。
 */
export default function sidebarState(visible: TToolId[], favorites: TToolId[], page: TPage): IState {
  const shortcuts = favorites.filter(id => {
    return visible.includes(id);
  });

  return {
    home: visible.at(0),
    shortcuts,
    searchCurrent: page !== "settings" && !shortcuts.includes(page)
  };
}
