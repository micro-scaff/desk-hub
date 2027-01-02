/** 读取宠物原始档案，保留首次创建和读取失败的区别。 */
import {
  readFileSync,
  statSync
} from "node:fs";
import {
  dirname
} from "node:path";

import homePath from "./path";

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
 * 读取原始档案，目录冲突和访问错误交由外层统一处理。
 * @param file 当前宠物档案路径。
 * @returns 档案原文，确实缺少档案时返回 undefined。
 */
function read(file: string): string | undefined {
  try {
    return readFileSync(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT" || !hasValidParent(file)) {
      throw error;
    }
  }
}

/**
 * 只在档案不存在时允许新建，格式和成长结算仍由 parseHome 处理。
 * @returns 未经业务校验的 JSON 数据，缺少文件时返回 null。
 */
export default function readHome(): unknown {
  const file = homePath();

  try {
    const text = read(file);

    if (text === undefined) {
      return null;
    }

    const saved: unknown = JSON.parse(text);

    if (saved === null) {
      throw new Error("宠物档案内容为空");
    }

    return saved;
  } catch (error) {
    throw new Error("无法读取本地数据，请检查文件格式和访问权限。", {
      cause: error
    });
  }
}
