/**
 * 只持久化录制目录，按需检测本地字幕资源和补齐缺失模型。
 */
import type {
  BrowserWindow
} from "electron";
import {
  dialog
} from "electron";

import {
  mkdir,
  readFile
} from "node:fs/promises";
import {
  join,
  isAbsolute
} from "node:path";

import saveExport from "@/platform/files/saveExport";

import type {
  IEngine,
  IMedia
} from "../../types";
import localEngine from "./localEngine";
import download from "./download";

/**
 * 管理录制保存位置和本地字幕资源。
 * @param main 录屏主窗口。
 * @param root 配置与模型所在目录。
 * @param movies 用户视频文件夹。
 * @returns 导出目录和语音模型设置服务。
 */
export default function preferences(main: BrowserWindow, root: string, movies: string): Pick<IMedia, "directory" | "engine" | "configure"> {
  const config = join(root, "settings.json");

  const defaultDirectory = join(movies, "DeskHub");

  /**
   * 只读取录制目录，忽略无效路径和无关配置。
   * @returns 已保存的绝对路径或系统默认视频目录下的应用目录。
   */
  async function load(): Promise<string> {
    try {
      const saved = JSON.parse(await readFile(config, "utf8")) as { directory?: unknown } | null;

      if (typeof saved?.directory === "string" && isAbsolute(saved.directory)) {
        return saved.directory;
      }
    } catch {

      // 首次启动无需配置文件。
    }

    return defaultDirectory;
  }

  /**
   * 原子保存用户确认的录制目录。
   * @param directory 新选择的目录或恢复后的默认目录。
   * @returns 已保存的目录。
   */
  async function save(directory: string): Promise<string> {
    await mkdir(root, {
      recursive: true
    });
    const settings = JSON.stringify({
      directory
    });

    await saveExport(config, Buffer.from(settings));

    return directory;
  }

  /**
   * 查询当前可用的本地字幕资源，不读取录制目录配置。
   * @returns 本地转写程序和模型的可用路径。
   */
  async function engine(): Promise<IEngine> {
    return localEngine(root);
  }

  let pending: Promise<string> | undefined;

  /**
   * 创建资源目录并下载通过校验的多语言模型。
   * @returns 已保存的模型文件路径。
   */
  async function install(): Promise<string> {
    await mkdir(root, {
      recursive: true
    });

    return download(root);
  }

  /**
   * 使用系统选择框更改录制目录。
   * @returns 选定的新目录，取消时返回原目录。
   */
  async function select(): Promise<string> {
    const directory = await load();

    const {
      canceled, filePaths
    } = await dialog.showOpenDialog(main, {
      title: "保存录制文件",
      defaultPath: directory,
      properties: [
        "openDirectory",
        "createDirectory"
      ]
    });

    const [
      path
    ] = filePaths;

    return !canceled && path && isAbsolute(path) ? save(path) : directory;
  }

  // 按操作顺序写入目录配置，避免较早的选择覆盖后续重置。
  let writes: Promise<unknown> = Promise.resolve();

  return {
    engine,

    /**
     * 串行处理录制目录的选择和重置。
     * @param action 读取当前值、查询默认值、选择目录或重置目录。
     * @returns 本次操作对应的录制目录。
     */
    async directory(action) {
      if (action === "default") {
        return defaultDirectory;
      }

      if (action === true || action === "reset") {
        const next = writes.then(() => {
          return action === true ? select() : save(defaultDirectory);
        });

        writes = next.catch(() => {
          return undefined;
        });

        return next;
      }

      await writes;

      return load();
    },

    /**
     * 仅在已有转写程序且缺少模型时补齐资源，并发请求共用下载任务。
     * @param kind 仅接受下载模型的操作。
     * @returns 检测或下载完成后的本地字幕资源。
     */
    async configure(kind) {
      if (kind !== "download") {
        throw new TypeError("无效的字幕资源操作。");
      }

      const current = await engine();

      if (current.model || !current.cli) {
        return current;
      }

      pending ??= install().finally(() => {
        pending = undefined;
      });
      await pending;

      return engine();
    }
  };
}
