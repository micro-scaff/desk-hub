import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

interface IState {
  home?: TToolId;
  shortcuts: TToolId[];
  allCurrent: boolean;
}

/**
 * 首页遵循工具注册顺序。停用只影响显示，收藏位置保留到下次启用。
 * @param visible 按注册顺序排列的已启用工具。
 * @param favorites 包含停用工具的完整收藏顺序。
 * @param page 当前页面。
 * @returns 首页入口、可见收藏和全部工具入口的选中状态。
 */
export default function sidebarState(visible: TToolId[], favorites: TToolId[], page: TPage): IState {
  const shortcuts = favorites.filter(id => {
    return visible.includes(id);
  });

  return {
    home: visible.at(0),
    shortcuts,
    allCurrent: page !== "settings" && !shortcuts.includes(page)
  };
}
