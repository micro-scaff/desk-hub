/** 观察 macOS 和 Windows 的鼠标右键，向宠物浮层提供目标位置。 */
import {
  screen
} from "electron";

import {
  spawn
} from "node:child_process";
import {
  createRequire
} from "node:module";
import {
  join
} from "node:path";
import {
  createInterface
} from "node:readline";

import type IPoint from "../../types/geometry/IPoint";

interface IMonitor {
  start: () => void;
  take: () => IPoint | undefined;
  stop: () => void;
}

// 只检查右键按下沿，不拦截消息。父进程退出后自动结束。
const windowsScript = `
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Windows.Forms
$parent = Get-Process -Id ${process.pid}
$down = $true
while (!$parent.HasExited) {
  $right = [System.Windows.Forms.Control]::MouseButtons -band [System.Windows.Forms.MouseButtons]::Right
  if ($right -and !$down) { [Console]::WriteLine("right") }
  $down = $right
  Start-Sleep -Milliseconds 16
}
`;

/**
 * 观察右键按下，返回逻辑屏幕坐标。不会改变前台应用或鼠标事件传递。
 * @param notify 收到右键落点时的回调。
 * @returns 释放本次观察的方法。
 */
export default function watchRightClick(notify: (point: IPoint) => void): () => void {
  if (process.platform === "darwin") {
    const monitor = createRequire(import.meta.url)("./mac-right-click.node") as IMonitor;

    monitor.start();
    const timer = setInterval(() => {
      const point = monitor.take();

      if (point) {
        notify(point);
      }
    }, 32);

    return () => {
      clearInterval(timer);
      monitor.stop();
    };
  }

  if (process.platform === "win32") {
    const child = spawn(join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe"), [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      windowsScript
    ], {
      windowsHide: true
    });

    child.on("error", error => {
      console.warn(error);
    });
    const output = createInterface({
      input: child.stdout
    });

    output.on("line", line => {
      if (line === "right") {
        notify(screen.getCursorScreenPoint());
      }
    });

    return () => {
      output.close();
      child.kill();
    };
  }

  throw new Error("当前平台不支持桌面右键定位");
}
