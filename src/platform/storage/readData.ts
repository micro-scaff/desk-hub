import {
  app
} from "electron";

import {
  mkdirSync,
  readFileSync,
  renameSync
} from "node:fs";
import {
  dirname,
  join
} from "node:path";

import pathFor from "./pathFor";
import type TDataKey from "./TDataKey";

/**
 * 缺少文件和读取失败必须区分，避免覆盖无权限或已损坏的档案。
 * @param file 存档路径。
 * @returns 文件原文，不存在时返回空。
 */
function read(file: string): string | undefined {
  try {
    return readFileSync(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}

function parse(text: string, key: TDataKey): unknown {
  const data: unknown = JSON.parse(text);

  if (key === "pets" && data === null) {
    throw new Error("宠物档案内容为空");
  }

  return data;
}

/**
 * 首次读取时迁移旧版宠物档案。新档存在时始终优先，迁移失败不初始化空档。
 * @param key 工具标识或应用设置。
 * @returns 已保存的数据，从未保存时返回空。
 */
export default function readData(key: TDataKey): unknown {
  try {
    const file = pathFor(key);

    const text = read(file);

    if (text !== undefined) {
      return parse(text, key);
    }

    if (key === "pets") {
      const previous = join(app.getPath("userData"), "modules", key, "data.json");

      const legacy = read(previous);

      if (legacy !== undefined) {
        const data = parse(legacy, key);

        mkdirSync(dirname(file), {
          recursive: true
        });
        renameSync(previous, file);

        return data;
      }
    }

    return null;
  } catch (error) {
    throw new Error("无法读取本地数据，请检查文件格式和访问权限。", {
      cause: error
    });
  }
}
