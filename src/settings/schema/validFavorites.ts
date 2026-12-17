import {
  toolIds
} from "@/shared/contracts/tools";
import type {
  TToolId
} from "@/shared/contracts/tools";

/** 允许主动清空和收藏已停用的工具，但每个有效编号只能出现一次。 */
export default function validFavorites(value: unknown): value is TToolId[] {
  if (!Array.isArray(value) || value.length > toolIds.length) {
    return false;
  }

  const remaining = new Set(toolIds);

  for (const id of value) {
    if (!remaining.delete(id)) {
      return false;
    }
  }

  return true;
}
