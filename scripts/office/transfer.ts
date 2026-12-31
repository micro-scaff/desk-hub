/**
 * 通过系统 curl 下载构建依赖，在终端显示传输进度并按落盘字节数续传。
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
 * 每次请求前重新读取文件大小，避免 curl 内部重试回退到首次请求的偏移量。
 * @param url 当前安装包或备用归档的 HTTPS 地址。
 * @param target 当前来源对应的临时文件路径。
 * @returns 是否使用了已有数据，供校验失败时判断是否需要完整重下。
 */
export default async function transfer(url: string, target: string): Promise<boolean> {
  for (let attempt = 0; ; attempt++) {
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
        "--speed-limit",
        "1",
        "--speed-time",
        "120",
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

      if (!retry || attempt >= 2) {
        throw error;
      }

      console.warn(`下载中断，准备第 ${attempt + 1}/2 次重试`);
      // eslint-disable-next-line no-await-in-loop -- 失败后短暂退避，再根据磁盘上的新进度重试。
      await setTimeout(1000 * (attempt + 1));
    }
  }
}
