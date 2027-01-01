/**
 * 在搜索和工具管理中提供相同的收藏操作、反馈和撤销行为。
 */
import {
  useState
} from "react";

import t from "@/i18";
import {
  toolIds
} from "@/shared/contracts/tools";
import type {
  TToolId
} from "@/shared/contracts/tools";

import editFavorites from "./editFavorites";
import favoriteMessage from "./favoriteMessage";
import type IFeedback from "./IFeedback";
import reorderFavorites from "./reorderFavorites";
import sameFavorites from "./sameFavorites";

interface IActions {
  feedback?: IFeedback;
  edit: (id: TToolId, step?: -1 | 0 | 1, target?: TToolId) => void;
  undo: () => void;
  reset: () => void;
}

/**
 * 切换收藏与启停相互独立，排序只移动侧栏可见的收藏。
 * @param favorites 包含已停用工具的完整收藏顺序。
 * @param visible 已启用的工具。
 * @param change 保存完整收藏列表的回调。
 * @param error 最近一次保存失败提示。
 * @returns 当前操作的反馈、编辑、撤销及清除提示方法。
 */
export default function useFavoriteActions(
    favorites: TToolId[],
    visible: TToolId[],
    change: (next: TToolId[]) => void,
    error?: string
): IActions {
  const [
    lastAction,
    setLastAction
  ] = useState<IFeedback>();

  // 其他入口调整过顺序时，不能用旧的操作快照覆盖新顺序。
  const feedback = !error && lastAction && sameFavorites(lastAction.expected, favorites) ? lastAction : undefined;

  /**
   * 提交星标、方向按钮或拖放操作。
   * @param id 正在编辑的工具。
   * @param step 按钮移动方向，默认值 0 切换星标。
   * @param target 拖放目标，提供时优先按拖放位置排序。
   * @returns {void} 无返回值。
   */
  function edit(id: TToolId, step: -1 | 0 | 1 = 0, target?: TToolId): void {
    const next = target
      ? reorderFavorites(favorites, visible, id, target)
      : editFavorites(favorites, step ? visible : toolIds, id, step);

    if (next === favorites) {
      return;
    }

    const position = step || target ? next.filter(item => {
      return visible.includes(item);
    }).indexOf(id) + 1 : undefined;

    setLastAction({
      expected: next,
      previous: favorites,
      message: favoriteMessage(id, favorites, position)
    });
    change(next);
  }

  /**
   * 恢复上一次编辑前的完整收藏顺序。
   * @returns {void} 无返回值。
   */
  function undo(): void {
    if (!feedback?.previous) {
      return;
    }

    change(feedback.previous);
    setLastAction({
      expected: feedback.previous,
      message: t("common:lastActionUndone")
    });
  }

  /**
   * 清除当前视图的操作反馈。
   * @returns {void} 无返回值。
   */
  function reset(): void {
    setLastAction(undefined);
  }

  return {
    feedback,
    edit,
    undo,
    reset
  };
}
