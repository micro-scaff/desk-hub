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

interface ISettings extends IEngine {
  directory: string;
}

/**
 * 管理录制保存位置，自动复用本地字幕资源和旧版设置。
 * @param main 录屏主窗口。
 * @param root 配置与模型所在目录。
 * @param movies 用户视频文件夹。
 * @returns 导出目录和语音模型设置服务。
 */
export default function preferences(main: BrowserWindow, root: string, movies: string): Pick<IMedia, "directory" | "engine" | "configure"> {
  const config = join(root, "settings.json");

  const defaults = {
    cli: "",
    model: "",
    directory: join(movies, "DeskHub")
  };

  const load = async (): Promise<ISettings> => {
    try {
      const saved = JSON.parse(await readFile(config, "utf8"));

      if (saved && typeof saved === "object" && !Array.isArray(saved)) {
        const {
          directory
        } = saved;

        return {
          ...defaults,
          ...saved,
          directory: typeof directory === "string" && isAbsolute(directory) ? directory : defaults.directory
        };
      }
    } catch {

      // 首次启动无需配置文件。
    }

    return defaults;
  };

  const save = async (directory: string): Promise<string> => {
    await mkdir(root, {
      recursive: true
    });
    const settings = JSON.stringify({
      ...await load(),
      directory
    });

    await saveExport(config, Buffer.from(settings));

    return directory;
  };

  async function engine(): Promise<IEngine> {
    return localEngine(root, await load());
  }

  let pending: Promise<string> | undefined;

  async function install(): Promise<string> {
    await mkdir(root, {
      recursive: true
    });

    return download(root);
  }

  async function select(): Promise<string> {
    const {
      directory
    } = await load();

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
    async directory(action) {
      if (action === "default") {
        return defaults.directory;
      }

      if (action === true || action === "reset") {
        const next = writes.then(() => {
          return action === true ? select() : save(defaults.directory);
        });

        writes = next.catch(() => {
          return undefined;
        });

        return next;
      }

      await writes;
      const {
        directory
      } = await load();

      return directory;
    },
    async configure(kind) {
      const current = await engine();

      // 保留旧版 IPC 的调用兼容，任何操作都不会弹出选择模型或可执行文件的对话框。
      if (kind !== "download" || current.model || !current.cli) {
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
