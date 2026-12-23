import {
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  join
} from "node:path";

import t from "@/i18";
import onDocumentNavigation from "@/platform/windows/onDocumentNavigation";

import convertOffice from "./convertOffice";
import findOffice from "./findOffice";
import registerOutput from "./registerOutput";

/**
 * 注册办公文档转换服务，取消或失败的任务不发送完成通知。
 * @param main 主窗口。
 * @param onExported 每批导出完成后的通知。
 * @returns {void} 无返回值。
 */
export default function registerOffice(main: BrowserWindow, onExported?: () => void): void {
  const {
    ipc
  } = main.webContents;

  const resources = app.isPackaged
    ? process.resourcesPath
    : join(app.getAppPath(), ".cache/office-runtime", `${process.platform}-${process.arch}`);

  const missing = t("common:missingLibreOffice");

  const jobs = new Map<string, AbortController>();

  const waiting = new Set<Promise<Uint8Array>>();

  function cancelAll(): void {
    for (const job of jobs.values()) {
      job.abort();
    }
  }

  onDocumentNavigation(main.webContents, cancelAll);
  main.webContents.on("destroyed", cancelAll);
  app.once("before-quit", event => {
    if (waiting.size === 0) {
      return;
    }

    event.preventDefault();
    cancelAll();
    void Promise.allSettled(waiting).then(() => {
      app.quit();
    });
  });
  registerOutput(main, onExported);
  ipc.handle("office:status", async () => {
    const engine = await findOffice(resources);

    return {
      ready: Boolean(engine),
      detail: engine ? t("common:bundledLibreOffice") : missing
    };
  });
  ipc.handle("office:cancel", (_event, id: string) => {
    jobs.get(id)?.abort();
  });
  ipc.handle("office:convert", async (_event, id: string, name: string, bytes: Uint8Array) => {
    if (typeof id !== "string" || !id || jobs.has(id) || jobs.size >= 3) {
      throw new Error("转换任务已在运行，请稍后重试。");
    }

    const job = new AbortController();

    jobs.set(id, job);
    const task = findOffice(resources).then(engine => {
      if (!engine) {
        throw new Error(missing);
      }

      return convertOffice(engine, name, bytes, job.signal, join(app.getPath("userData"), "office-cache"));
    });

    waiting.add(task);

    try {
      return await task;
    } finally {
      jobs.delete(id);
      waiting.delete(task);
    }
  });
}
