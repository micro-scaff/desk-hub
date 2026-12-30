import {
  randomUUID
} from "node:crypto";
import {
  closeSync,
  mkdirSync,
  openSync,
  renameSync,
  unlinkSync,
  writeFileSync
} from "node:fs";
import {
  mkdir,
  open,
  rename,
  unlink
} from "node:fs/promises";
import {
  dirname,
  join
} from "node:path";

function temporary(path: string): string {
  return join(dirname(path), `.${randomUUID()}.tmp`);
}

/**
 * 在目标目录排他创建临时文件，完整写入后替换 JSON 存档。
 * @param path 目标存档路径。
 * @param value 可序列化为 JSON 的内容。
 * @returns JSON 存档替换完成的任务。
 */
async function writeJson(path: string, value: unknown): Promise<void> {
  const content = JSON.stringify(value);

  const pending = temporary(path);

  await mkdir(dirname(path), {
    recursive: true
  });
  const file = await open(pending, "wx", 0o600);

  try {
    try {
      await file.writeFile(content, "utf8");
    } finally {
      await file.close();
    }

    await rename(pending, path);
  } catch (error) {
    await unlink(pending).catch(() => {
      return undefined;
    });

    throw error;
  }
}

/**
 * 同步保存小型配置，调用方在替换成功后才能更新内存状态。
 * @param path 目标存档路径。
 * @param value 可序列化为 JSON 的内容。
 * @param space 每层 JSON 的缩进空格数，默认紧凑输出。
 * @returns {void} 无返回值。
 */
writeJson.sync = (path: string, value: unknown, space?: number): void => {
  const content = JSON.stringify(value, null, space);

  const pending = temporary(path);

  mkdirSync(dirname(path), {
    recursive: true
  });
  const file = openSync(pending, "wx", 0o600);

  try {
    try {
      writeFileSync(file, content, "utf8");
    } finally {
      closeSync(file);
    }

    renameSync(pending, path);
  } catch (error) {
    unlinkSync(pending);

    throw error;
  }
};

export default writeJson;
