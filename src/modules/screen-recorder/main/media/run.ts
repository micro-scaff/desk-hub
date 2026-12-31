import {
  spawn
} from "node:child_process";

/**
 * 不经命令行解释器运行本地媒体程序，限制日志占用，避免随录制时长增长。
 * @param program 已配置的本地程序绝对路径。
 * @param args 独立参数列表。
 * @param cwd 当前任务私有工作目录。
 * @param timeout 最大运行毫秒数。
 * @param consume 按块消费标准输出，未指定时忽略。
 * @returns 进程标准错误，供媒体探测与静音检测使用。
 */
export default function run(program: string, args: string[], cwd: string, timeout = 21_600_000, consume?: (data: Buffer) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn(program, args, {
      cwd,
      windowsHide: true,
      timeout,
      stdio: [
        "ignore",
        "pipe",
        "pipe"
      ]
    });

    if (consume) {
      proc.stdout.on("data", consume);
    } else {
      proc.stdout.resume();
    }

    let log = "";

    proc.stderr.setEncoding("utf8");
    proc.stderr.on("data", (data: string) => {
      log += data;

      if (log.length > 2_000_000) {
        log = log.slice(-1_000_000);
      }
    });
    proc.once("error", reject);
    proc.once("close", (code, signal) => {
      if (code === 0) {
        resolve(log);
      } else {
        reject(new Error(signal ? "媒体处理被中止，请检查文件时长和可用空间。" : log.trim().slice(-600) || "媒体程序未能完成任务。"));
      }
    });
  });
}
