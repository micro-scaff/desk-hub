import {
  lstatSync,
  readFileSync,
  unlinkSync
} from "node:fs";
import {
  join
} from "node:path";

import writeJson from "@/platform/storage/writeJson";

const name = ".deskhub-reset.json";

/**
 * 仅记录用户选择的重置范围，不接收或保存待删除的路径。
 */
const resetRequest = {

  /**
   * 原子提交重置请求，旧进程仍可正常完成退出前的存档。
   * @param root 应用数据目录。
   * @param clearPets 是否清空宠物。
   * @returns {void} 无返回值。
   */
  save(root: string, clearPets: boolean): void {
    writeJson.sync(join(root, name), {
      clearPets
    });
  },

  /**
   * 仅识别本应用写入的完整标记，拒绝链接、损坏或缺失的标记。
   * @param root 应用数据目录。
   * @returns 是否清空宠物，无有效请求时返回 undefined。
   */
  read(root: string): boolean | undefined {
    const path = join(root, name);

    const stat = lstatSync(path, {
      throwIfNoEntry: false
    });

    if (!stat?.isFile() || stat.nlink !== 1 || stat.size > 64) {
      return;
    }

    const text = readFileSync(path, "utf8");

    try {
      const value: unknown = JSON.parse(text)?.clearPets;

      if (typeof value === "boolean") {
        return value;
      }
    } catch {

      // 损坏的标记不能触发数据删除。
    }
  },

  /**
   * 全部清理完成或安排重启失败后撤销标记。
   * @param root 应用数据目录。
   * @returns {void} 无返回值。
   */
  remove(root: string): void {
    unlinkSync(join(root, name));
  }
};

export default resetRequest;
