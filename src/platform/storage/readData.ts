import {
  readFileSync
} from "node:fs";

import pathFor from "./pathFor";
import type TDataKey from "./TDataKey";

/** 只有文件不存在才返回空值，读取失败时保留错误以免覆盖损坏的存档。 */
export default function readData(key: TDataKey): unknown {
  try {
    return JSON.parse(readFileSync(pathFor(key), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }

    throw new Error("无法读取本地数据，请检查文件格式和访问权限。", {
      cause: error
    });
  }
}
