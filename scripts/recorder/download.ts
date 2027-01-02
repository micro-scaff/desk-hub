/** 下载和校验录屏引擎、字幕源码及离线模型，确保正式缓存中只写入校验通过的内容。 */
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

import lockDownload from "../office/lockDownload.ts";
import releaseDownload from "../office/releaseDownload.ts";
import transfer from "../office/transfer.ts";

/** 模型和源码使用十六进制 SHA-256，npm 归档使用 Base64 编码的 SHA-512。 */
type TSource = {
  file: string;
  url: string;
  label?: string;
} & ({
  sha256: string;
} | {
  sha512: string;
});

/**
 * 流式比对摘要，读取文件时的系统错误直接抛出。
 * @param path 正式缓存或下载片段的路径。
 * @param source 资源来源和固定摘要。
 * @returns 仅当文件内容与预期摘要一致时返回 true。
 */
async function matches(path: string, source: TSource): Promise<boolean> {
  const hash = createHash("sha512" in source ? "sha512" : "sha256");

  for await (const block of createReadStream(path)) {
    hash.update(block);
  }

  return "sha512" in source ? hash.digest("base64") === source.sha512 : hash.digest("hex") === source.sha256;
}

/**
 * 复用已校验的缓存，保留网络中断的片段。续传后摘要不符时从头下载一次。
 * @param source 待下载资源的文件名、地址和固定摘要。
 * @param cache 录屏构建缓存目录，默认使用项目内的 .cache/recorder。
 * @returns 已通过校验的本地资源路径。
 */
export default async function download(source: TSource, cache = resolve(".cache/recorder")): Promise<string> {
  const file = join(cache, source.file);

  if (existsSync(file)) {
    if (await matches(file, source)) {
      return file;
    }

    console.warn(`录屏资源缓存校验失败，重新下载：${file}`);
  }

  mkdirSync(cache, {
    recursive: true
  });
  const pending = `${file}.part`;

  const lock = lockDownload(file);

  try {
    for (let attempt = 0; ; attempt++) {
      // eslint-disable-next-line no-await-in-loop -- 只有续传结果损坏时才从头开始第二次传输。
      const resumed = await transfer(source.url, pending);

      // 服务器也可能在文件已完整时拒绝续传，先校验再决定是否重下。
      // eslint-disable-next-line no-await-in-loop -- 每次传输都必须独立校验。
      if (await matches(pending, source)) {
        renameSync(pending, file);

        return file;
      }

      const label = source.label ?? ("sha512" in source ? "FFmpeg 归档" : "离线字幕模型");

      const message = `${label}校验失败：${pending}`;

      try {
        rmSync(pending, {
          force: true
        });
      } catch (error) {
        throw new Error(message, {
          cause: error
        });
      }

      if (!resumed || attempt > 0) {
        throw new Error(message);
      }

      console.warn(`${message}，改为完整下载。`);
    }
  } finally {
    await releaseDownload(lock);
  }
}
