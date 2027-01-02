/** 仅在重置时识别应原位保留的宠物档案和父目录，禁止跟随链接。 */
import {
  lstatSync
} from "node:fs";
import {
  join
} from "node:path";

import petPath from "@/platform/storage/petPath";

/**
 * 检查每一级父目录与最终文件类型，先完成所有校验再开始清理。
 * @param root 用户数据根目录。
 * @param segments 相对于根目录的档案路径段。
 * @returns 已存在档案和全部父目录的绝对路径，档案不存在时返回空数组。
 */
function existing(root: string, segments: readonly string[]): string[] {
  let path = root;

  const paths: string[] = [];

  for (const [
    index,
    segment
  ] of segments.entries()) {
    path = join(path, segment);
    const info = lstatSync(path, {
      throwIfNoEntry: false
    });

    if (!info) {
      return [];
    }

    if (index < segments.length - 1) {
      if (!info.isDirectory()) {
        throw new Error("宠物存档目录不可用。");
      }
    } else if (!info.isFile()) {
      throw new Error("宠物存档不是普通文件。");
    }

    paths.push(path);
  }

  return paths;
}

/**
 * 收集当前及历史文件的原始路径，既不读取档案内容也不改动位置。
 * @param root 用户数据根目录。
 * @returns 执行保留重置时应跳过的路径集合。
 */
export default function petArchives(root: string): Set<string> {
  return new Set([
    ...existing(root, petPath),
    ...existing(root, [
      "resources",
      "pets",
      "data.json"
    ]),
    ...existing(root, [
      "modules",
      "pets",
      "data.json"
    ])
  ]);
}
