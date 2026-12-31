import type {
  BrowserWindow,
  DesktopCapturerSource
} from "electron";

import {
  spawn
} from "node:child_process";

import appAudioPath from "./appAudioPath";

/**
 * 根据已选窗口编号启动限于该应用的采集进程，失败时禁止自动回退至全局音频。
 * @param main 录制所在的主窗口。
 * @param source 当前已授权的画面来源。
 * @returns 结束当前音频采集的方法。
 */
export default function appAudio(main:BrowserWindow, source:()=>DesktopCapturerSource | undefined):()=>void {
  const web = main.webContents;

  let stop:(()=>void) | undefined;

  function close():void {
    stop?.();
    stop = undefined;
  }

  web.ipc.on("recorder:appStop", close);
  web.ipc.handle("recorder:appStart", () => {
    close();
    const id = source()?.id.match(/^window:(\d+):/u)?.[1];

    if(!id) {
      throw new Error("请选择要录音的窗口。");
    }

    const executable = appAudioPath();

    if (!executable) {
      throw new Error("当前系统或安装包不支持单独录制应用声音。");
    }

    const child = spawn(executable, [
      id
    ], {
      windowsHide: true
    });

    let closed = false;

    let carry = Buffer.alloc(0);

    child.stdout.on("data", (block:Buffer) => {
      const data = Buffer.concat([
        carry,
        block
      ]);

      const size = data.length - data.length % 4;

      carry = Buffer.from(data.subarray(size));

      if(!closed && size && !web.isDestroyed()) {
        web.send("recorder:appSamples", new Float32Array(data.buffer, data.byteOffset, size / 4));
      }
    });

    return new Promise<void>((resolve, reject) => {
      let ready = false;

      const timer = setTimeout(() => {
        child.kill();
      }, 12_000);

      stop = () => {
        closed = true;
        clearTimeout(timer);
        child.kill();
      };

      function failed():void {
        clearTimeout(timer);

        if(!closed && ready && !web.isDestroyed()) {
          web.send("recorder:appSamples", new Float32Array());
        }

        reject(new Error("此系统无法单独录制所选应用的声音。请检查权限或改用系统声音。"));
      }

      child.on("error", failed);
      child.once("exit", failed);
      child.stderr.on("data", (data:Buffer) => {
        if (!data.toString().includes("READY")) {
          return;
        }

        ready = true;
        clearTimeout(timer);
        resolve();
      });
    });
  });

  return close;
}
