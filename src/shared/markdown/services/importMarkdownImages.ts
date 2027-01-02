/** 校验并依次导入 Markdown 编辑器中的图片。 */
import describeError from "@/shared/utils/image/describeError";

import markdownImageLimit from "../utils/markdownImageLimit";
import isMarkdownImage from "../utils/isMarkdownImage";

interface IResult {
  markdown: string;
  error: string;
}

// 丢弃目录、控制字符和 Markdown 分隔符，避免文件名截断 alt 文本或生成额外链接。
function safeName(name: string): string {
  const leaf = name.split(/[\\/]/u).at(-1) ?? "";

  const clean = leaf.replaceAll(/[^\p{L}\p{M}\p{N}._-]+/gu, " ").trim();

  return [
    ...clean
  ].slice(0, 80).join("") || "图片";
}

/**
 * 校验图片并确认保存结果可作为本地图片路径。
 * @param file 选择的图片文件。
 * @param save 保存图片并返回相对路径。
 * @param signal 批量导入任务的取消信号。
 * @returns 校验通过的图片相对路径。
 */
async function saveOne(file: File, save: (bytes: Uint8Array) => Promise<string>, signal?: AbortSignal): Promise<string> {
  const image = file.type && file.type !== "application/octet-stream"
    ? (/^image\/(?:png|jpe?g|webp)$/iu).test(file.type)
    : (/\.(?:png|jpe?g|webp)$/iu).test(file.name);

  if (!image) {
    throw new Error("仅支持 PNG、JPG 和 WebP 图片。");
  }

  if (file.size > markdownImageLimit) {
    throw new Error(`图片过大，请先压缩至 ${markdownImageLimit / 1024 / 1024} MB 以内。`);
  }

  if (file.size === 0) {
    throw new Error("图片内容为空，请重新选择。");
  }

  const buffer = await file.arrayBuffer().catch(() => {
    throw new Error("文件无法读取，请检查文件是否已移动。");
  });

  signal?.throwIfAborted();
  const path = await save(new Uint8Array(buffer));

  if (!isMarkdownImage(path)) {
    throw new Error("保存后的图片路径无效，请重试。");
  }

  return path;
}

/**
 * 按选择顺序逐张导入图片，单张失败时继续处理后面的文件。
 * @param files 按插入顺序排列的图片文件。
 * @param save 保存图片字节并返回资源相对路径的函数。
 * @param signal 可选的取消信号，用于停止后续导入。
 * @returns 可一次插入正文的图片标记，以及导入失败的原因汇总。
 */
export default async function importMarkdownImages(
    files: readonly File[],
    save: (bytes: Uint8Array) => Promise<string>,
    signal?: AbortSignal
): Promise<IResult> {
  const lines: string[] = [];

  const failures: string[] = [];

  for (const file of files) {
    if (signal?.aborted) {
      break;
    }

    const name = safeName(file.name);

    try {
      // eslint-disable-next-line no-await-in-loop -- 限制大图解码时的内存占用，并保持文件顺序。
      const path = await saveOne(file, save, signal);

      lines.push(`![${name}](${path})`);
    } catch (error) {
      if (signal?.aborted) {
        break;
      }

      const message = describeError(error);

      const safe = !message || (/[\\/]/u).test(message) ? "图片保存失败，请检查文件和存储空间。" : message;

      failures.push(files.length === 1 ? safe : `「${name}」${safe}`);
    }
  }

  return {
    markdown: lines.join("\n"),
    error: failures.join(" ")
  };
}
