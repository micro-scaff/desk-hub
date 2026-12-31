import {
  createRequire
} from "node:module";
import {
  join
} from "node:path";
import {
  spawn
} from "node:child_process";
import {
  createInterface
} from "node:readline";

/**
 * 获取指针按钮与常用组合键的按下状态，仅在用户启用相应特效时启动。
 * @param clicks 是否显示点击。
 * @param keys 是否显示常用组合键。
 * @returns 读取和结束观察的方法。
 */
export default function signals(clicks:boolean, keys:boolean):{read: ()=>number;
stop: ()=>void;} {
  if((clicks || keys) && process.platform === "darwin") {
    const read = createRequire(__filename)(join(__dirname, "record-signals.node")) as (buttons:boolean, shortcuts:boolean)=>number;

    return {
      read: () => {
        return read(clicks, keys);
      },
      stop: () => {
        return undefined;
      }
    };
  }

  let value = 0;

  if((clicks || keys) && process.platform === "win32") {
    const script = `
Add-Type -AssemblyName System.Windows.Forms
$parent = Get-Process -Id ${process.pid}
${keys ? "Add-Type 'using System.Runtime.InteropServices; public class CommandKey { [DllImport(\"user32.dll\")] public static extern short GetAsyncKeyState(int vk); }'" : ""}
$old = 0
while (!$parent.HasExited) {
 $n = 0
 ${clicks ? `$mouse = [System.Windows.Forms.Control]::MouseButtons
 if ($mouse -band [System.Windows.Forms.MouseButtons]::Left) { $n += 1 }
 if ($mouse -band [System.Windows.Forms.MouseButtons]::Right) { $n += 2 }` : ""}
 ${keys ? `if ([System.Windows.Forms.Control]::ModifierKeys -band [System.Windows.Forms.Keys]::Control) {
   $i=0
   foreach ($k in 67,88,86,65,83,90,70,80) {
      $i++
      if ([CommandKey]::GetAsyncKeyState($k) -lt 0) {
        $n += $i*4
        if ([System.Windows.Forms.Control]::ModifierKeys -band [System.Windows.Forms.Keys]::Shift) { $n += 64 }
        break
      }
   }
 }` : ""}
 if ($n -ne $old) { [Console]::WriteLine($n); $old = $n }
 Start-Sleep -Milliseconds 20
}`;

    const child = spawn(join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe"), [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      script
    ], {
      windowsHide: true
    });

    child.on("error", console.warn);
    const reader = createInterface({
      input: child.stdout
    });

    reader.on("line", line => {
      value = Number(line);
    });

    return {
      read: () => {
        return value;
      },
      stop: () => {
        reader.close();child.kill();
      }
    };
  }

  return {
    read: () => {
      return 0;
    },
    stop: () => {
      return undefined;
    }
  };
}
