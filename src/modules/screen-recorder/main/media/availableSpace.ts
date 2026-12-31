import * as fs from "node:fs/promises";
import {
  execFile
} from "node:child_process";
import {
  join,
  parse
} from "node:path";
import {
  promisify
} from "node:util";

/**
 * 检测录制目录剩余可用空间；旧版 Windows 的 Node 16 使用系统卷信息。
 * @param directory 用户选择的存储目录。
 * @returns 当前可用字节，无法获取时返回负数。
 */
export default async function availableSpace(directory: string): Promise<number> {
  await fs.mkdir(directory, {
    recursive: true
  });

  if (typeof fs.statfs === "function") {
    const {
      bsize, bavail
    } = await fs.statfs(directory);

    return bsize * bavail;
  }

  const {
    root
  } = parse(directory);

  const system = process.env.SystemRoot;

  if (process.platform !== "win32" || !system || !(/^[a-z]:\\$/iu).test(root)) {
    return -1;
  }

  const tool = join(system, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");

  try {
    const command = "(New-Object System.IO.DriveInfo -ArgumentList $env:DESKHUB_DRIVE).AvailableFreeSpace";

    const {
      stdout
    } = await promisify(execFile)(tool, [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      command
    ], {
      windowsHide: true,
      timeout: 3500,
      env: {
        ...process.env,
        DESKHUB_DRIVE: root
      }
    });

    const size = Number(stdout.trim() || "NaN");

    if (Number.isFinite(size)) {
      return size;
    }
  } catch {

    // 组策略可能禁用 PowerShell，继续依靠每个分块的写入回执。
  }

  return -1;
}
