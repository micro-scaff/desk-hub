import {
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  spawn
} from "node:child_process";
import {
  basename
} from "node:path";
import {
  writeFile
} from "node:fs/promises";

import sharedImages from "./sharedImages";
import config from "./config";

/** 仅在用户点击发送且确认程序和实参后执行。图像、剪贴板内容永不参与程序选择。 */
export default async function sendImage(win: BrowserWindow, png: Uint8Array): Promise<boolean> {
  const {
    application, args
  } = config.get();

  if (!application) {
    throw new Error("请先在设置的「截屏与贴图」中选择接收程序。");
  }

  const mac = process.platform === "darwin" && application.toLowerCase().endsWith(".app");

  const {
    response
  } = await dialog.showMessageBox(win, {
    type: "question",
    buttons: [
      "取消",
      "发送"
    ],
    defaultId: 0,
    cancelId: 0,
    message: `将当前截图发送到 ${basename(application)}？`,
    detail: [
      application,
      ...args
    ].join("\n")
  });

  if (response !== 1) {
    return false;
  }

  const file = sharedImages.allocate();

  const cleanup = (): void => {
    sharedImages.remove(file);
  };

  try {
    await writeFile(file, png, {
      flag: "wx",
      mode: 0o600
    });
    const custom = args.map(arg => {
      return arg.replaceAll("{file}", () => {
        return file;
      });
    });

    const params = args.some(arg => {
      return arg.includes("{file}");
    })
      ? custom
      : [
        ...custom,
        file
      ];

    const launch = mac
      ? (args.length > 0
        ? [
          "-n",
          "-a",
          application,
          "--args",
          ...params
        ]
        : [
          "-a",
          application,
          file
        ])
      : params;

    await new Promise<void>((resolve, reject) => {
      const proc = spawn(mac ? "/usr/bin/open" : application, launch, {
        stdio: "ignore",
        shell: false
      });

      proc.once("error", reject);

      if (mac) {
        proc.once("exit", code => {
          return code === 0 ? resolve() : reject(new Error("无法打开指定应用。"));
        });
      } else {
        proc.once("spawn", resolve);
      }

      proc.unref();
    });
    setTimeout(cleanup, 600_000).unref();

    return true;
  } catch {
    cleanup();

    throw new Error("启动程序失败，请重新选择接收程序。");
  }
}
