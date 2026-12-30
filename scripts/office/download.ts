import {
  execFileSync
} from "node:child_process";
import {
  createHash,
  randomUUID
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
import type officeRelease from "./release.ts";

type TInstaller = Pick<ReturnType<typeof officeRelease>, "name" | "hash" | "urls">;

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
 * 获取 LibreOffice 官方原始安装包，命中缓存时仍重新校验文件摘要。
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

  const temp = `${path}.${randomUUID()}.part`;

  const errors: unknown[] = [];

  for (const url of urls) {
    const target = url.endsWith(".wapt") ? `${temp}.wapt` : temp;

    try {
      console.info(`下载构建依赖 ${url}`);
      execFileSync(process.platform === "win32" ? "curl.exe" : "curl", [
        "--proto",
        "=https",
        "--fail",
        "--silent",
        "--show-error",
        "--location",
        "--connect-timeout",
        "20",
        "--max-time",
        "900",
        "--retry",
        "2",
        "--output",
        target,
        url
      ], {
        stdio: "inherit"
      });

      if (target !== temp) {
        // eslint-disable-next-line no-await-in-loop -- 先提取本次下载的 MSI，再执行统一校验。
        await extractWapt(target, name, temp);
      }

      // eslint-disable-next-line no-await-in-loop -- 仅在当前来源下载或校验失败时尝试下一个来源。
      await verify(temp, hash);
      renameSync(temp, path);

      return path;
    } catch (error) {
      errors.push(error);
      console.warn(`LibreOffice 下载或校验失败：${error instanceof Error ? error.message : String(error)}`);
    } finally {
      if (target !== temp) {
        rmSync(target, {
          force: true
        });
      }

      rmSync(temp, {
        force: true
      });
    }
  }

  throw new AggregateError(errors, `无法取得已校验的 ${name}，请检查网络或预先放入 ${cache}`);
}
