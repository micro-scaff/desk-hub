/** 读取宠物原始档案，保留首次创建和读取失败的区别。 */
import {
  readFileSync
} from "node:fs";

import homePath from "./path";

/**
 * 只在档案不存在时允许新建，格式和成长结算仍由 parseHome 处理。
 * @returns 未经业务校验的 JSON 数据，缺少文件时返回 null。
 */
export default function readHome(): unknown {
  const file = homePath();

  try {
    const saved: unknown = JSON.parse(readFileSync(file, "utf8"));

    if (saved === null) {
      throw new Error("宠物档案内容为空");
    }

    return saved;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }

    throw new Error("无法读取本地数据，请检查文件格式和访问权限。", {
      cause: error
    });
  }
}
