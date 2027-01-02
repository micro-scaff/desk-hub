/**
 * 缓存 LibreOffice 构建依赖，下载中断时保留进度，校验通过后才写入正式缓存。
 */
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

import extractWapt from "./extractWapt.ts";
import lockDownload from "./lockDownload.ts";
import releaseDownload from "./releaseDownload.ts";
import type officeRelease from "./release.ts";
import transfer from "./transfer.ts";

type TInstaller = Pick<ReturnType<typeof officeRelease>, "name" | "hash" | "urls">;

/**
 * 流式校验原始 DMG 或 MSI，缓存和新下载的文件使用同一份官方摘要。
 * @param path 待检查的安装包路径。
 * @param hash 当前平台和版本预期的 SHA-256 摘要。
 * @returns 校验成功后结束，摘要不匹配时抛出错误。
 */
async function verify(path: string, hash: string): Promise<void> {
  const digest = createHash("sha256");

  const file: AsyncIterable<Buffer> = createReadStream(path);

  for await (const chunk of file) {
    digest.update(chunk);
  }

  if (digest.digest("hex") !== hash) {
    throw new Error(`LibreOffice 安装文件校验失败：${path}`);
  }
}

/**
 * 在当前来源的总时限内续传并校验，续传被拒或原有片段损坏时可从头再试一次。
 * @param installer 原始安装包的名称和预期摘要。
 * @param url 当前来源地址。
 * @param path 校验成功后使用的正式缓存路径。
 * @returns 完成校验并保存原始安装包后结束。
 */
async function downloadSource(installer: TInstaller, url: string, path: string): Promise<void> {
  const archive = url.endsWith(".wapt");

  const target = archive ? `${path}.wapt.part` : `${path}.part`;

  const candidate = archive ? `${path}.extract` : target;

  const source = {
    startedAt: performance.now(),
    hasFallback: url !== installer.urls.at(-1)
  };

  console.info(`下载构建依赖 ${url}`);

  for (let attempt = 0; ; attempt++) {
    // eslint-disable-next-line no-await-in-loop -- 网络中断的片段留给下次续传，只有内容无效才重新下载。
    const resumed = await transfer(url, target, source);

    try {
      if (archive) {
        rmSync(candidate, {
          force: true
        });
        // eslint-disable-next-line no-await-in-loop -- 每次校验前单独提取 MSI，不把归档当作安装包续传。
        await extractWapt(target, installer.name, candidate);
      }

      // eslint-disable-next-line no-await-in-loop -- 需先确定续传结果是否有效。
      await verify(candidate, installer.hash);
    } catch (error) {

      // 磁盘空间不足等本地错误不代表下载内容损坏。
      if (error instanceof Error && "syscall" in error) {
        throw error;
      }

      rmSync(target, {
        force: true
      });

      if (!resumed || attempt > 0) {
        throw error;
      }

      console.warn("无法续传或已有内容校验失败，改为完整下载。");

      continue;
    }

    renameSync(candidate, path);

    return;
  }
}

/**
 * 优先复用经校验的 LibreOffice 原始安装包，来源超时或内容无效时再切换备用地址。
 * @param installer 安装包文件名、预期摘要与按优先级排列的下载地址。
 * @param cache 原始安装包的缓存目录。
 * @returns 校验成功的本地安装包路径。
 */
export default async function downloadOffice(installer: TInstaller, cache = resolve(".cache/libreoffice")): Promise<string> {
  const {
    name, hash, urls
  } = installer;

  mkdirSync(cache, {
    recursive: true
  });
  const path = join(cache, name);

  if (existsSync(path)) {
    await verify(path, hash);

    return path;
  }

  const lock = lockDownload(path);

  try {
    const errors: unknown[] = [];

    for (const url of urls) {
      try {
        // eslint-disable-next-line no-await-in-loop -- 仅在当前来源下载或校验失败时尝试下一个来源。
        await downloadSource(installer, url, path);
      } catch (error) {
        if (error instanceof Error && ("syscall" in error || ("signal" in error && error.signal))) {
          throw error;
        }

        errors.push(error);
        console.warn(`LibreOffice 下载或校验失败：${error instanceof Error ? error.message : String(error)}`);

        continue;
      }

      // 校验和改名已成功，释放备用源片段时的短暂占用不影响安装包。
      // eslint-disable-next-line no-await-in-loop -- 仅在成功的来源返回前释放片段。
      await Promise.all([
        releaseDownload(`${path}.part`),
        releaseDownload(`${path}.wapt.part`)
      ]);
      console.info(`下载完成，SHA-256 校验通过：${name}`);

      return path;
    }

    throw new AggregateError(errors, `无法取得已校验的 ${name}，可重新运行以续传或预先放入 ${cache}`);
  } finally {
    try {
      await releaseDownload(`${path}.extract`);
    } finally {
      await releaseDownload(lock);
    }
  }
}
