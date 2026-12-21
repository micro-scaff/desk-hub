import {
  writeFile
} from "node:fs/promises";
import {
  extname,
  join
} from "node:path";

function shorten(stem: string): string {
  if (Buffer.byteLength(stem) <= 228) {
    return stem;
  }

  // 保留页码并按完整字符截断，给重名序号和扩展名留出空间。
  const suffix = stem.match(/-(?:\d{1,12}|长图)$/)?.[0] ?? "";

  let remaining = 228 - Buffer.byteLength(suffix);

  let result = "";

  for (const character of stem) {
    remaining -= Buffer.byteLength(character);

    if (remaining < 0) {
      break;
    }

    result += character;
  }

  return result + suffix;
}

function outputName(name: string, bytes: Uint8Array): string {
  if (!(bytes instanceof Uint8Array) || !bytes.byteLength || bytes.byteLength > 256 * 1024 * 1024) {
    throw new Error("导出内容为空或超过 256 MB。");
  }

  if (typeof name !== "string" || !(/\.(?:pdf|png|jpg|zip)$/i).test(name) || (/^[. ]|[\\/:*?"<>|\p{Cc}]/u).test(name)) {
    throw new Error("导出文件名或格式无效。");
  }

  const extension = extname(name);

  const prefix = (/^(?:con|prn|aux|nul|com\d|lpt\d)\./i).test(name) ? "_" : "";

  return prefix + shorten(name.slice(0, -extension.length)) + extension;
}

/** 只允许在用户选中的目录内新建文件，排他写入也能避免符号链接和重名竞争。 */
async function saveOutput(folder: string, name: string, bytes: Uint8Array): Promise<void> {
  const file = outputName(name, bytes);

  const extension = extname(file);

  for (let count = 1; ; count++) {
    const dest = count === 1 ? file : `${file.slice(0, -extension.length)} (${count})${extension}`;

    try {
      // eslint-disable-next-line no-await-in-loop -- 名称冲突后再尝试下一个编号。
      await writeFile(join(folder, dest), bytes, {
        flag: "wx"
      });

      return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
        throw error;
      }
    }
  }
}

saveOutput.nameFor = outputName;

export default saveOutput;
