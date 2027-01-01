/**
 * 按完整收藏列表编辑星标或移动相邻的可见项。
 */
import type {
  TToolId
} from "@/shared/contracts/tools";

/**
 * 使用完整收藏顺序。排序只交换两个可见位置，保留中间被停用的工具。
 * @param favorites 修改前的完整收藏列表。
 * @param visible 当前启用的工具。
 * @param id 本次操作的工具标识。
 * @param step 移动方向，零表示切换收藏状态。
 * @returns 调整后的完整收藏顺序。
 */
export default function editFavorites(
    favorites: TToolId[],
    visible: TToolId[],
    id: TToolId,
    step: -1 | 0 | 1 = 0
): TToolId[] {
  if (!visible.includes(id)) {
    return favorites;
  }

  const index = favorites.indexOf(id);

  if (!step) {
    return index === -1 ? [
      ...favorites,
      id
    ] : favorites.filter(item => {
      return item !== id;
    });
  }

  if (index === -1) {
    return favorites;
  }

  for (let i = index + step; i >= 0 && i < favorites.length; i += step) {
    const neighbor = favorites[i];

    if (visible.includes(neighbor)) {
      const next = [
        ...favorites
      ];

      next[index] = neighbor;
      next[i] = id;

      return next;
    }
  }

  return favorites;
}
