/**
 * 比较收藏的工具编号与顺序，不依赖 IPC 传输前后的数组引用。
 */
import type {
  TToolId
} from "@/shared/contracts/tools";

/**
 * 判断两份收藏是否表示同一份完整顺序。
 * @param left 第一份收藏，包含已停用项。
 * @param right 第二份收藏，包含已停用项。
 * @returns 工具数量和每个位置的编号都相同时返回真。
 */
export default function sameFavorites(left: TToolId[], right: TToolId[]): boolean {
  return left.length === right.length && left.every((id, index) => {
    return right[index] === id;
  });
}
