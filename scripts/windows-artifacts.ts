/** 在 Windows 应用装配、NSIS 压缩和安装包生成阶段检查可用空间与发布限制。 */
import {
  statSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  resolve
} from "node:path";

import availableSpace from "../src/modules/screen-recorder/main/media/availableSpace.ts";

const gib = 1024 ** 3;

/**
 * 分别检查输出目录和系统临时目录，兼顾构建机工作区和临时文件位于不同盘符的情况。
 * @param stage 当前构建阶段。
 * @param output 安装包所在目录。
 * @param architectures 本次安装包的目标架构数量。
 * @returns {Promise<void>} 检查完成后结束，磁盘已满时抛出错误。
 */
export async function checkWindowsSpace(stage: "Windows" | "Win7" | "NSIS", output: string, architectures: number): Promise<void> {

  // 按每套解包目录及对应的压缩中间文件估算，仅用于预警，避免因估算值误拦截构建。
  const reserve = (stage === "NSIS" ? 2 : 4) * architectures;

  const locations = [
    {
      directory: resolve(output),
      recommended: reserve
    },
    {
      directory: tmpdir(),
      recommended: 2
    }
  ];

  await Promise.all(locations.map(async ({
    directory, recommended
  }) => {
    let free: number;

    try {
      free = await availableSpace(directory);
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOSPC") {
        throw error;
      }

      // 部分文件系统不提供卷统计，保留后续实际写入时的错误检查。
      console.warn(`${stage} 无法读取磁盘空间：${directory}`, error);

      return;
    }

    if (free === 0) {
      throw new Error(`${stage} 构建目录所在磁盘已满：${directory}`);
    }

    if (free < 0) {
      console.warn(`${stage} 无法读取磁盘空间：${directory}`);

      return;
    }

    const message = `${stage} 可用空间 ${(free / gib).toFixed(2)} GiB，目录 ${directory}`;

    if (free < recommended * gib) {
      console.warn(`${message}，建议预留 ${recommended} GiB`);
    } else {
      console.info(message);
    }
  }));
}

/**
 * 确认安装包非空，并在发布流水线上按 GitHub Release 的单个附件限制逐一检查。
 * @param file 已由 electron-builder 生成的安装包绝对路径。
 * @returns {void} 无返回值。
 */
export function checkWindowsInstaller(file: string): void {
  const info = statSync(file);

  if (!info.isFile() || info.size === 0) {
    throw new Error(`Windows 安装包无效或为空：${file}`);
  }

  console.info(`Windows 安装包 ${(info.size / gib).toFixed(3)} GiB：${file}`);

  if (info.size >= 2 * gib) {
    const message = `GitHub Release 单个附件必须小于 2 GiB：${file}`;

    if (process.env.GITHUB_ACTIONS === "true") {
      throw new Error(message);
    }

    console.warn(message);
  }
}
