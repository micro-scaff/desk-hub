import {
  createHash
} from "node:crypto";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  renameSync,
  rmSync
} from "node:fs";
import {
  join,
  resolve
} from "node:path";

import modelSource from "../../src/modules/screen-recorder/main/media/modelSource.ts";
import transfer from "../office/transfer.ts";

async function verify(path: string): Promise<void> {
  const hash = createHash("sha256");

  for await (const block of createReadStream(path)) {
    hash.update(block);
  }

  if (hash.digest("hex") !== modelSource.sha256) {
    throw new Error(`离线字幕模型校验失败，请清理损坏的缓存后重试：${path}`);
  }
}

/**
 * 复用经过校验的多语言模型。只在构建机缺少缓存时才下载，再原子替换目标。
 * @returns 通过摘要校验的模型文件绝对路径。
 */
export default async function prepareModel(): Promise<string> {
  const cache = resolve(".cache/recorder");

  const file = join(cache, modelSource.file);

  if (existsSync(file)) {
    await verify(file);

    return file;
  }

  mkdirSync(cache, {
    recursive: true
  });
  const pending = `${file}.${process.pid}.part`;

  try {
    await transfer(modelSource.url, pending);
    await verify(pending);
    renameSync(pending, file);

    return file;
  } finally {
    rmSync(pending, {
      force: true
    });
  }
}
