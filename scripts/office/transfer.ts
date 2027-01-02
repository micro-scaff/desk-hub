/**
 * 按来源限制构建依赖的传输时间，显示 curl 进度并按落盘字节数续传。
 */
import {
  execFileSync
} from "node:child_process";
import {
  statSync
} from "node:fs";
import {
  setTimeout
} from "node:timers/promises";

/** 同一安装包地址的重试状态。 */
interface ISource {

  /** 当前来源首次下载时的 performance.now() 毫秒值，完整重下时沿用。 */
  startedAt: number;

  /** 后续是否还有可替代的下载地址。 */
  hasFallback: boolean;
}

// DNS、连接失败、响应中断、超时和传输层错误可以从已写入的位置继续。
const transient = new Set([
  5,
  6,
  7,
  16,
  18,
  28,
  52,
  55,
  56,
  92
]);

/**
 * 同一来源的所有重试共享时限，每次请求前重新读取文件大小，避免丢失已下载的进度。
 * @param url 当前安装包或备用归档的 HTTPS 地址。
 * @param target 当前来源对应的临时文件路径。
 * @param source 多来源安装包的下载状态，省略时按独立资源计算单次调用的时限。
 * @returns 是否使用了已有数据，供校验失败时判断是否需要完整重下。
 */
export default async function transfer(url: string, target: string, source?: ISource): Promise<boolean> {

  // 有备用地址时尽快换源，最后一个安装包地址则允许在慢速网络下完整下载。
  const minutes = source?.hasFallback ? 10 : (source ? 120 : 45);

  const deadline = (source?.startedAt ?? performance.now()) + minutes * 60_000;

  const speedLimit = (source?.hasFallback ? 128 : 8) * 1024;

  for (let attempt = 0; ; attempt++) {
    const remaining = Math.ceil((deadline - performance.now()) / 1000);

    if (remaining <= 0) {
      throw new Error(`下载超过当前来源的 ${minutes} 分钟时限：${url}`);
    }

    const offset = statSync(target, {
      throwIfNoEntry: false
    })?.size ?? 0;

    const resume = offset > 0;

    if (resume) {
      console.info(`断点续传，已下载 ${(offset / 1024 / 1024).toFixed(2)} MiB，以下进度为剩余部分`);
    }

    try {
      execFileSync(process.platform === "win32" ? "curl.exe" : "curl", [
        "--proto",
        "=https",
        "--fail",
        "--location",
        "--connect-timeout",
        "20",
        "--max-time",
        String(remaining),
        "--speed-limit",
        String(speedLimit),
        "--speed-time",
        "90",
        "--write-out",
        "%{http_code}",
        ...resume ? [
          "--continue-at",
          "-"
        ] : [],
        "--output",
        target,
        url
      ], {
        encoding: "utf8",
        stdio: [
          "ignore",
          "pipe",
          "inherit"
        ]
      });

      return resume;
    } catch (error) {
      const {
        status, stdout
      } = error as {
        status?: number;
        stdout?: string;
      };

      // 可能恰好在写完最后一个字节后中断，先交给调用方校验，避免重复下载。
      if (resume && (status === 33 || stdout === "416")) {
        return true;
      }

      const retry = transient.has(status ?? 0) || (/^(?:408|429|5\d\d)$/).test(stdout ?? "");

      const delay = 1000 * (attempt + 1);

      if (!retry || attempt >= 2 || performance.now() + delay >= deadline) {
        throw error;
      }

      console.warn(`下载中断，准备第 ${attempt + 1}/2 次重试`);
      // eslint-disable-next-line no-await-in-loop -- 失败后短暂退避，再根据磁盘上的新进度重试。
      await setTimeout(delay);
    }
  }
}
