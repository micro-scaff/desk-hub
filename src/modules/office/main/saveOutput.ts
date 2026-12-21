import {
  writeFile
} from "node:fs/promises";
import {
  extname,
  join
} from "node:path";

function outputName(name: string, bytes: Uint8Array): string {
  if (!(bytes instanceof Uint8Array) || !bytes.byteLength || bytes.byteLength > 256 * 1024 * 1024) {
    throw new Error("导出内容为空或超过 256 MB。");
  }

  if (typeof name !== "string" || !(/\.(?:pdf|png|jpg|zip)$/i).test(name) || (/^[. ]|[\\/:*?"<>|\p{Cc}]/u).test(name)) {
    throw new Error("导出文件名或格式无效。");
  }

  const extension = extname(name);

  const prefix = (/^(?:con|prn|aux|nul|com\d|lpt\d)\./i).test(name) ? "_" : "";

  let stem = name.slice(0, -extension.length);

  // 给自动重名序号和后缀留够文件系统字节数。
  while (Buffer.byteLength(stem) > 228) {
    stem = stem.slice(0, -1);
  }

  return prefix + stem + extension;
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
