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
