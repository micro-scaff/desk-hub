import {
  isDeepStrictEqual
} from "node:util";

import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import type ISnapshot from "./ISnapshot";
import type planImport from "./planImport";

/**
 * 用户查看预览时，便签窗仍可能写入。仅检查本次勾选的存档，避免覆盖刚保存的内容。
 * @param plan 预览时生成的导入计划。
 * @param keys 用户选择的存档类别。
 * @param current 确认导入时重新读取的存档。
 * @param isNoteOpen 判断指定便签是否仍在桌面打开的函数。
 * @returns {void} 无返回值。
 */
export default function verifySelection(
    plan: ReturnType<typeof planImport>,
    keys: TTransferKey[],
    current: ISnapshot,
    isNoteOpen: (id: string) => boolean
): void {
  if (!Array.isArray(keys) || keys.length === 0 || keys.length > plan.preview.items.length || new Set(keys).size !== keys.length) {
    throw new Error("请选择要导入的数据。");
  }

  for (const key of keys) {
    const item = plan.preview.items.find(row => {
      return row.key === key;
    });

    if (!item || !(item.added + item.updated + (item.images ?? 0))) {
      throw new Error("导入选项无效，请重新选择文件。");
    }

    if (!isDeepStrictEqual(current[key], plan.base[key])) {
      throw new Error("预览后本机数据已变化，请重新选择文件并确认。");
    }
  }

  if (keys.includes("notes") && plan.changedNotes.some(id => {
    return isNoteOpen(id);
  })) {
    throw new Error("要更新的便签正在桌面打开，请关闭对应便签后重新导入，或取消勾选便签。");
  }
}
