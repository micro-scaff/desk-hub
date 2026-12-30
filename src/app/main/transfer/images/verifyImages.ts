import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import type IImageFile from "./IImageFile";
import readResource from "./readResource";

/**
 * 在异步备份后再次核对所选类别的图片，避免覆盖预览期间新增或改动的文件。
 * @param files 预览时确定的目标图片。
 * @param keys 用户勾选的类别。
 * @param root 本机资源目录。
 * @returns 所有选中图片都通过复核后完成的任务。
 */
export default async function verifyImages(files: IImageFile[], keys: TTransferKey[], root: string): Promise<void> {
  for (const file of files) {
    if (file.keys.every(key => {
      return !keys.includes(key);
    })) {
      continue;
    }

    // eslint-disable-next-line no-await-in-loop -- 只读取所选类别，并在提交前顺序复核目标文件。
    const current = await readResource(root, file.path);

    if (current === null ? file.previous !== null : file.previous === null || !Buffer.from(current).equals(file.previous)) {
      throw new Error(`预览后图片 ${file.path} 已变化，请重新选择文件。`);
    }
  }
}
