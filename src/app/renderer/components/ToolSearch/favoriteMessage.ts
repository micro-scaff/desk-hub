import t from "@/i18";
import type {
  TToolId
} from "@/shared/contracts/tools";

/** 根据收藏操作生成当前语言的结果提示。 */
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
