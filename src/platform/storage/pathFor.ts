import {
  app
} from "electron";

import {
  join
} from "node:path";

import type TDataKey from "./TDataKey";

/**
 * 定位当前存档，日常读写和 CSV 批量替换共用同一路径。
 * @param key 工具标识或应用设置。
 * @returns 用户数据目录下的绝对文件路径。
 */
export default function pathFor(key: TDataKey): string {
  const root = app.getPath("userData");

  if (key === "settings") {
    return join(root, "settings.json");
  }

  return join(root, key === "pets" ? "resources" : "modules", key, "data.json");
}
