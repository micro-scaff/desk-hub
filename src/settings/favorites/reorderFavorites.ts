/**
 * 在保留停用工具位置的前提下调整收藏顺序。
 */
import type {
  TToolId
} from "@/shared/contracts/tools";

/**
 * 将收藏移动到目标的可见位置，保留停用工具在完整列表中的位置。
 * @param favorites 完整收藏列表。
 * @param visible 当前启用的工具。
 * @param source 被拖动的工具。
 * @param target 放置目标。
 * @returns 调整后的收藏列表。
 */
export default function reorderFavorites(favorites: TToolId[], visible: TToolId[], source: TToolId, target: TToolId): TToolId[] {
  const ordered = favorites.filter(id => {
    return visible.includes(id);
  });

  const from = ordered.indexOf(source);

  const to = ordered.indexOf(target);

  if (from === -1 || to === -1 || from === to) {
    return favorites;
  }

  ordered.splice(from, 1);
  ordered.splice(to, 0, source);
  let index = 0;

  return favorites.map(id => {
    return (visible.includes(id) ? ordered[index++] : id);
  });
}
