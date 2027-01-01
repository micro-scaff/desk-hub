/**
 * 在录制重置时验证 Windows 短路径，排除指向外部位置的目录联接。
 */
import {
  lstat
} from "node:fs/promises";
import {
  dirname,
  relative,
  resolve
} from "node:path";

/**
 * Windows 的 realpath 会展开短文件名。逐级核对目录身份，避免把父目录联接当成短名。
 * @param path 索引或素材目录的原路径。
 * @param actual 系统解析后的完整路径。
 * @returns 两条路径在共同父目录以下的每一级均指向同一个普通目录时返回 true。
 */
export default async function sameWindowsDirectory(path: string, actual: string): Promise<boolean> {
  let source = resolve(path);

  let target = actual;

  while (relative(source, target) !== "") {
    const parent = dirname(source);

    const targetParent = dirname(target);

    if (parent === source || targetParent === target) {
      return false;
    }

    // eslint-disable-next-line no-await-in-loop -- 逐级拒绝链接和目录联接，遇到不匹配立即停止。
    const entries = await Promise.all([
      lstat(source, {
        bigint: true
      }),
      lstat(target, {
        bigint: true
      })
    ]);

    const [
      entry,
      expected
    ] = entries;

    if (!entry.isDirectory() || !expected.isDirectory() || entry.ino === 0n ||
      entry.dev !== expected.dev || entry.ino !== expected.ino) {
      return false;
    }

    source = parent;
    target = targetParent;
  }

  return true;
}
