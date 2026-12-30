import {
  spawn
} from "node:child_process";
import type {
  ChildProcess
} from "node:child_process";
import {
  join
} from "node:path";

// soffice 在部分系统上会派生 soffice.bin。只清理本次启动的进程树，不终止用户已打开的文档。
function stop(child: ChildProcess): void {
  if (!child.pid) {
    return;
  }

  if (process.platform === "win32") {
    const kill = spawn(join(process.env.SystemRoot ?? "C:\\Windows", "System32", "taskkill.exe"), [
      "/T",
      "/F",
      "/PID",
      String(child.pid)
    ], {
      stdio: "ignore",
      windowsHide: true
    });

    kill.on("error", () => {
      child.kill();
    });
    kill.on("exit", code => {
      if (code !== 0) {
        child.kill();
      }
    });

    return;
  }

  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    child.kill();
  }
}

/**
 * 运行独立的文档转换进程，在取消或超过三分钟时终止本次进程树。
 * @param executable 内置 LibreOffice 可执行文件路径。
 * @param args 传给转换程序的命令行参数。
 * @param cwd 本次转换的工作目录。
 * @param signal 用户取消或页面关闭时触发的信号。
 * @param env 传给子进程的环境变量，默认继承当前进程。
 * @returns {Promise<void>} 正常退出时完成，启动失败、取消、超时或异常退出时拒绝。
 */
export default function runOffice(executable: string, args: string[], cwd: string, signal: AbortSignal, env = process.env): Promise<void> {
  signal.throwIfAborted();

  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd,
      env,
      detached: process.platform !== "win32",
      windowsHide: true,
      stdio: "ignore"
    });

    let timeout = false;

    const timer = setTimeout(() => {
      timeout = true;
      stop(child);
    }, 180_000);

    const cancel = (): void => {
      stop(child);
    };

    signal.addEventListener("abort", cancel, {
      once: true
    });

    child.once("error", () => {
      reject(new Error("无法启动内置 LibreOffice，请检查执行权限或修复安装。"));
    });
    child.once("close", code => {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);

      if (signal.aborted) {
        reject(new Error("已取消转换。"));
      } else if (timeout) {
        reject(new Error("文档转换超时，请检查文件是否可正常打开或尝试减小文件。"));
      } else if (code === 0) {
        resolve();
      } else {
        reject(new Error("LibreOffice 无法完成转换，请检查文档并重试。"));
      }
    });
  });
}
