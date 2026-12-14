import {
  app
} from "electron";

import {
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync
} from "node:fs";
import {
  dirname,
  join
} from "node:path";

import type {
  TToolId
} from "@/shared/contracts/tools";

type TDataKey = TToolId | "settings";

function pathFor(key: TDataKey): string {
  const root = app.getPath("userData");

  return key === "settings"
    ? join(root, "settings.json")
    : join(root, "modules", key, "data.json");
}

export function readData(key: TDataKey): unknown {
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

// Small JSON records are serialized by the main process. Only publish a complete file.
export function writeData(key: TDataKey, value: unknown): void {
  const path = pathFor(key);

  mkdirSync(dirname(path), {
    recursive: true
  });
  writeFileSync(`${path}.tmp`, JSON.stringify(value, null, 2), "utf8");
  renameSync(`${path}.tmp`, path);
}
