/**
 * 解析并管理截图和图片导出的默认保存位置与自定义目录。
 */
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

/**
 * 在系统图片目录中使用与录制目录同名的 DeskHub 子目录。
 * @returns 本机图片默认目录，无法获取系统位置时返回空字符串。
 */
function picturesDirectory(): string {
  try {
    const pictures = app.getPath("pictures");

    return pictures ? join(pictures, "DeskHub") : "";
  } catch {

    // 系统目录不可用时仍允许进入设置，改选自定义目录。
    return "";
  }
}

/**
 * 解析当前生效的保存位置，保留用户是否选择跟随系统图片目录的信息。
 * @returns 含实际目录和默认目录标记的截图设置。
 */
function settings(): IOutputSettings {
  const prefs = config.get();

  return {
    ...prefs,
    directory: prefs.directory || picturesDirectory(),
    usingDefault: !prefs.directory
  };
}

/**
 * 打开或写入前按需创建默认目录，自定义目录仅检查是否可用。
 * @returns 已确认存在的保存目录路径。
 */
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

/**
 * 统一解析、检查和打开截图保存目录，为快速保存提供目标路径。
 */
const outputDirectory = {
  settings,
  ensure,

  /**
   * 向当前保存目录写入截图，自动避开同名文件。
   * @param png 需要保存的 PNG 数据。
   * @returns 最终写入的文件路径。
   */
  save: async (png: Uint8Array) => {
    return saveUnique(await ensure(), png);
  },

  /**
   * 检查保存位置并交给系统文件管理器打开。
   * @returns 系统接受打开请求后的完成信号。
   */
  open: async () => {
    const directory = await ensure();

    if (await shell.openPath(directory)) {
      throw new Error("无法打开截图保存目录，请检查目录权限。");
    }
  }
};

export default outputDirectory;
