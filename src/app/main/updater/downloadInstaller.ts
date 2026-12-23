import {
  createHash
} from "node:crypto";
import {
  open,
  unlink
} from "node:fs/promises";
import type {
  IncomingMessage
} from "node:http";
import {
  get
} from "node:https";
import {
  pipeline
} from "node:stream/promises";

interface IInstaller {
  url: string;
  size: number;
  sha256: string;
}

class VerificationError extends Error {
  readonly code = "VERIFICATION_FAILED";
}

const allowedOrigins = new Set([
  "https://github.com",
  "https://release-assets.githubusercontent.com",
  "https://objects.githubusercontent.com",
  "https://github-releases.githubusercontent.com"
]);

function request(url: string, signal: AbortSignal): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    const download = get(url, {
      signal,
      headers: {
        "User-Agent": "DeskHub",
        Accept: "application/octet-stream"
      }
    });

    function timeout(): void {
      download.destroy(new Error("下载安装包超时。"));
    }

    // 首包限时包括 DNS 和 TLS 握手。响应之后按空闲时间判断，允许大文件持续传输。
    const timer = setTimeout(timeout, 15_000);

    download.setTimeout(30_000, timeout);
    download.once("error", reject);
    download.once("close", () => {
      clearTimeout(timer);
    });
    download.once("response", response => {
      clearTimeout(timer);
      resolve(response);
    });
  });
}

async function follow(url: string, signal: AbortSignal): Promise<IncomingMessage> {
  let current = url;

  for (let hop = 0; hop <= 4; hop++) {
    // eslint-disable-next-line no-await-in-loop -- 下一次请求必须等待当前响应提供重定向地址。
    const response = await request(current, signal);

    const status = response.statusCode ?? 0;

    if (status === 200) {
      return response;
    }

    response.destroy();

    const {
      location
    } = response.headers;

    if (!location || ![
      301,
      302,
      303,
      307,
      308
    ].includes(status)) {
      throw new Error(`下载安装包失败，HTTP ${status}`);
    }

    const target = new URL(location, current);

    if (target.protocol !== "https:" || !allowedOrigins.has(target.origin) || target.username || target.password) {
      throw new VerificationError("安装包重定向地址无效。");
    }

    current = target.href;
  }

  throw new Error("下载安装包重定向次数过多。");
}

async function connect(url: string, signal: AbortSignal): Promise<IncomingMessage> {
  try {
    return await follow(url, signal);
  } catch (error) {
    if (signal.aborted || error instanceof VerificationError) {
      throw error;
    }

    return follow(`https://gh-proxy.com/${url}`, signal);
  }
}

/**
 * 从项目发布附件流式下载 Windows 安装包，代理仅提供文件内容，始终按官方摘要校验。
 * @param asset 主进程确认的安装包地址、字节数和 SHA-256 摘要。
 * @param file 独占创建的临时文件路径。
 * @param progress 整数进度回调，校验通过才报告 100。
 * @param signal 取消本次请求和磁盘写入的信号。
 * @returns 文件完整写入且校验通过后完成。
 */
export default async function downloadInstaller(asset: IInstaller, file: string, progress: (percent: number) => void, signal: AbortSignal): Promise<void> {
  const bytes = asset.size;

  if (!(/^https:\/\/github\.com\/micro-scaff\/desk-hub\/releases\/download\/[\w-][\w.-]*\/[\w.-]+\.exe$/).test(asset.url) ||
    !Number.isSafeInteger(bytes) || bytes <= 0 || !(/^[a-f0-9]{64}$/).test(asset.sha256)) {
    throw new VerificationError("安装包信息无效。");
  }

  const handle = await open(file, "wx");

  try {
    const response = await connect(asset.url, signal);

    const length = response.headers["content-length"];

    if (length !== undefined && Number(length) !== bytes) {
      response.destroy();

      throw new VerificationError("安装包声明长度不匹配。");
    }

    const hash = createHash("sha256");

    let received = 0;

    let percent = 0;

    async function *verify(chunks: AsyncIterable<Buffer>): AsyncGenerator<Buffer> {
      for await (const chunk of chunks) {
        received += chunk.length;

        if (received > bytes) {
          throw new VerificationError("安装包超过预期大小。");
        }

        hash.update(chunk);

        const next = Math.min(99, Math.floor(received * 100 / bytes));

        if (next > percent) {
          percent = next;
          progress(percent);
        }

        yield chunk;
      }
    }

    await pipeline(response, verify, handle.createWriteStream(), {
      signal
    });

    if (received !== bytes || hash.digest("hex") !== asset.sha256) {
      throw new VerificationError("安装包校验失败。");
    }

    progress(100);
  } catch (error) {
    await handle.close();
    await unlink(file);

    throw error;
  }
}
