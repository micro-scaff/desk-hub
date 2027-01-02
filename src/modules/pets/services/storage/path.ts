/** 定位当前版本的独立宠物档案，不查找或迁移历史文件。 */
import {
  app
} from "electron";

import {
  join
} from "node:path";

import rules from "../../config/rules.json" with { type: "json" };

/**
 * 每次访问时读取用户数据根目录，与宿主的导入导出、应用重置保持同一路径。
 * @returns 当前版本 home.json 的绝对路径。
 */
export default function homePath(): string {
  return join(app.getPath("userData"), "resources", "pets", `v${rules.version}`, "home.json");
}
