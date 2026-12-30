import {
  join
} from "node:path";

import {
  pathFor
} from "@/platform/storage";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import type ITransferFile from "./ITransferFile";
import type prepareImport from "./prepareImport";
import replaceFiles from "./replaceFiles";

/**
 * 将所选存档、缺失的图片和导入前备份作为同一批文件提交或回滚。
 * @param plan 已完成校验的导入计划。
 * @param keys 本次选择的类别。
 * @param backup 导入前的完整 Excel 备份。
 * @param root 用户数据目录。
 * @returns {void} 无返回值。
 */
export default function persistImport(plan: Awaited<ReturnType<typeof prepareImport>>, keys: TTransferKey[], backup: Uint8Array, root: string): void {
  const files: ITransferFile[] = keys.map(key => {
    return {
      path: pathFor(key),
      content: JSON.stringify(plan.next[key], null, 2)
    };
  });

  for (const image of plan.images) {
    if (image.previous === null && image.keys.some(key => {
      return keys.includes(key);
    })) {
      files.push({
        path: join(root, "resources", image.path),
        content: image.data,
        exclusive: true
      });
    }
  }

  files.unshift({
    path: join(root, "backups", "before-import.xlsx"),
    content: backup
  });
  replaceFiles(files);
}
