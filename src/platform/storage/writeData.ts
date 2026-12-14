import {
  mkdirSync,
  renameSync,
  writeFileSync
} from "node:fs";
import {
  dirname
} from "node:path";

import pathFor from "./pathFor";
import type TDataKey from "./TDataKey";

/** 主进程串行写入小型存档。先写临时文件，成功后再替换原文件。 */
export default function writeData(key: TDataKey, value: unknown): void {
  const path = pathFor(key);

  mkdirSync(dirname(path), {
    recursive: true
  });
  writeFileSync(`${path}.tmp`, JSON.stringify(value, null, 2), "utf8");
  renameSync(`${path}.tmp`, path);
}
