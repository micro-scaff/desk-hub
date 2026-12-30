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

/**
 * 在用户选择的目录内独占创建导出文件，遇到重名时追加递增序号。
 * @param folder 本次批量导出的目标目录。
 * @param name 带受支持扩展名的文件名。
 * @param bytes 待写入的导出内容。
 * @returns {Promise<void>} 文件写入成功后完成，无法写入时拒绝。
 */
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

/**
 * 为另存为对话框和批量导出校验文件内容，并生成适合本地文件系统的名称。
 * @param name 包含扩展名的建议文件名。
 * @param bytes 用于校验导出大小的文件内容。
 * @returns 规避保留名称并按字节数截短的文件名。
 */
saveOutput.nameFor = outputName;

export default saveOutput;
