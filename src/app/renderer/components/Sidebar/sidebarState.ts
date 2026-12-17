import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

interface IState {
  home?: TToolId;
  shortcuts: TToolId[];
  allCurrent: boolean;
}

/** 首页遵循工具注册顺序。停用只影响显示，收藏位置保留到下次启用。 */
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
