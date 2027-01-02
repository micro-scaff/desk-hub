/** 读取当前工具存档，只在目标文件不存在时返回空。 */
import {
  readFileSync,
  statSync
} from "node:fs";
import {
  dirname
} from "node:path";

import pathFor from "./pathFor";
import type TDataKey from "./TDataKey";

/**
 * Windows 在父目录被文件占用时也可能返回 ENOENT，需向上找到首个已存在的路径。
 * @param file 档案或尚未创建的目录路径。
 * @returns 最近已存在的上级路径是否为目录。
 */
function hasValidParent(file: string): boolean {
  const parent = dirname(file);

  const info = statSync(parent, {
    throwIfNoEntry: false
  });

  return info ? info.isDirectory() : parent !== file && hasValidParent(parent);
}

/**
 * 缺少文件和读取失败必须区分，避免覆盖无权限或已损坏的档案。
 * @param file 存档路径。
 * @param key 工具标识或应用设置。
 * @returns 文件原文，不存在时返回空。
 */
function read(file: string, key: TDataKey): string | undefined {
  try {
    return readFileSync(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT" || (key === "pets" && !hasValidParent(file))) {
      throw error;
    }
  }
}

/**
 * 解析 JSON，禁止用文件内的空值冒充尚未创建的宠物档案。
 * @param text 文件原文。
 * @param key 存储标识。
 * @returns 已解析的记录。
 */
function parse(text: string, key: TDataKey): unknown {
  const data: unknown = JSON.parse(text);

  if (key === "pets" && data === null) {
    throw new Error("宠物档案内容为空");
  }

  return data;
}

/**
 * 始终只读取当前路径，其他版本的文件不会被移动或改写。
 * @param key 工具标识或应用设置。
 * @returns 已保存的数据，从未保存时返回空。
 */
export default function readData(key: TDataKey): unknown {
  try {
    const file = pathFor(key);

    const text = read(file, key);

    return text === undefined ? null : parse(text, key);
  } catch (error) {
    throw new Error("无法读取本地数据，请检查文件格式和访问权限。", {
      cause: error
    });
  }
}
