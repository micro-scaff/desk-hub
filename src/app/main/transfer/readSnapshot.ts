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
