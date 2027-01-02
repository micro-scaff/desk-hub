/** 为各工具及应用级配置定位唯一的读写文件。 */
import {
  app
} from "electron";

import {
  join
} from "node:path";

import petPath from "./petPath";
import type TDataKey from "./TDataKey";

/**
 * 定位当前存档，日常读写和迁移批量替换共用同一路径。
 * @param key 工具标识或应用级记录标识。
 * @returns 用户数据目录下的绝对文件路径。
 */
export default function pathFor(key: TDataKey): string {
  const root = app.getPath("userData");

  if (key === "settings" || key === "onboarding") {
    return join(root, `${key}.json`);
  }

  if (key === "pets") {
    return join(root, ...petPath);
  }

  return join(root, "modules", key, "data.json");
}
