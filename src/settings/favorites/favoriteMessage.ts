/**
 * 生成收藏操作的本地化反馈。
 */
import t from "@/i18";
import type {
  TToolId
} from "@/shared/contracts/tools";

/**
 * 根据收藏操作生成当前语言的结果提示。
 * @param id 操作的工具标识。
 * @param favorites 操作前的收藏列表。
 * @param position 排序后显示的新位置，省略时表示切换收藏。
 * @returns 用于反馈本次操作的本地化文案。
 */
export default function favoriteMessage(id: TToolId, favorites: TToolId[], position?: number): string {
  const name = t(`tools:${id}`);

  if (position !== undefined) {
    return t("common:movedToPosition", {
      value1: name,
      value2: position
    });
  }

  return t(favorites.includes(id) ? "common:removedFromFavorites" : "common:addedToFavorites", {
    value1: name
  });
}
