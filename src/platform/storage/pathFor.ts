import {
  app
} from "electron";

import {
  join
} from "node:path";

import type TDataKey from "./TDataKey";

/** 全局设置独立存放，每个工具只读写自己目录里的数据文件。 */
export default function pathFor(key: TDataKey): string {
  const root = app.getPath("userData");

  return key === "settings"
    ? join(root, "settings.json")
    : join(root, "modules", key, "data.json");
}
