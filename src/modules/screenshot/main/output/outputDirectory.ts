import {
  app,
  shell
} from "electron";

import {
  mkdir,
  stat
} from "node:fs/promises";
import {
  join
} from "node:path";

import type IOutputSettings from "@/shared/contracts/capture/IOutputSettings";

import config from "./config";
import saveUnique from "./saveUnique";

function picturesDirectory(): string {
  try {
    const pictures = app.getPath("pictures");

    return pictures ? join(pictures, "desk-hub") : "";
  } catch {

    // 系统目录不可用时仍允许进入设置，改选自定义目录。
    return "";
  }
}

function settings(): IOutputSettings {
  const prefs = config.get();

  return {
    ...prefs,
    directory: prefs.directory || picturesDirectory(),
    usingDefault: !prefs.directory
  };
}

/** 只在打开或写入时创建默认目录。自定义路径可能位于暂时断开的外置盘上。 */
async function ensure(): Promise<string> {
  const {
    directory, usingDefault
  } = settings();

  if (!directory) {
    throw new Error("无法获取系统图片目录，请选择其他目录。");
  }

  if (usingDefault) {
    await mkdir(directory, {
      recursive: true
    });
  } else {
    const info = await stat(directory);

    if (!info.isDirectory()) {
      throw new Error("截图保存位置不是文件夹。");
    }
  }

  return directory;
}

const outputDirectory = {
  settings,
  ensure,
  save: async (png: Uint8Array) => {
    return saveUnique(await ensure(), png);
  },
  open: async () => {
    const directory = await ensure();

    if (await shell.openPath(directory)) {
      throw new Error("无法打开截图保存目录，请检查目录权限。");
    }
  }
};

export default outputDirectory;
