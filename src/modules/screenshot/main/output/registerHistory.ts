import {
  ipcMain,
  shell
} from "electron";
import type {
  WebContents
} from "electron";

import type History from "./History";

interface IOptions {
  history: History;
  run: <T>(job: () => Promise<T>) => Promise<T>;
  authorize: (sender: WebContents) => void;
  notify: () => void;
}

/**
 * 仅允许主窗口通过历史编号访问截图，不接受渲染进程传入的文件路径。
 * @param options 历史实例、串行队列、鉴权和刷新回调。
 */
export default function registerHistory(options: IOptions): void {
  const {
    history, run, authorize, notify
  } = options;

  ipcMain.handle("output:history", ({
    sender
  }) => {
    authorize(sender);

    return run(async () => {
      return history.list();
    });
  });
  ipcMain.handle("output:cache-stats", ({
    sender
  }) => {
    authorize(sender);

    return run(async () => {
      return history.stats();
    });
  });
  ipcMain.handle("output:read", ({
    sender
  }, id: string) => {
    authorize(sender);

    return run(() => {
      return history.read(id);
    });
  });
  ipcMain.handle("output:remove", ({
    sender
  }, id: string) => {
    authorize(sender);

    return run(async () => {
      await history.remove(id);
      notify();
    });
  });
  ipcMain.handle("output:reveal", ({
    sender
  }, id: string) => {
    authorize(sender);

    return run(async () => {
      const file = history.file(id);

      if (!file) {
        throw new Error("当前历史记录没有保存位置。");
      }

      await history.read(id);
      shell.showItemInFolder(file);
    });
  });
}
