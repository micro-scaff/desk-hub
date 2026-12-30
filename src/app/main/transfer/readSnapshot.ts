import {
  isDeepStrictEqual
} from "node:util";

import {
  readData
} from "@/platform/storage";
import {
  parseSettings
} from "@/settings/schema";
import type {
  ISettings
} from "@/settings/schema";

import type ISnapshot from "./ISnapshot";
import validateSnapshot from "./validateSnapshot";

/**
 * 核对磁盘上的设置并读取各类存档，检测到外部修改时中止迁移。
 * @param settings 主进程当前使用的设置。
 * @returns 通过校验的本机存档快照。
 */
export default function readSnapshot(settings: ISettings): ISnapshot {
  const saved = readData("settings");

  if (!isDeepStrictEqual(parseSettings(saved, process.platform === "darwin"), settings)) {
    throw new Error("本机设置文件有变化，请重启 DeskHub 后再试。");
  }

  return validateSnapshot({
    settings,
    tasks: readData("tasks") ?? [],
    notes: readData("notes") ?? [],
    calendar: readData("calendar") ?? [],
    pets: readData("pets")
  });
}
