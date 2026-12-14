import {
  app,
  ipcMain,
  utilityProcess
} from "electron";
import type {
  UtilityProcess
} from "electron";

import {
  join
} from "node:path";

import {
  validateImage
} from "@/platform/images";

type TVisionTool = "ocr" | "id-photo";
type TResult = string | Uint8Array;
interface IJob {
  resolve: (value: TResult) => void;
  reject: (error: Error) => void;
}

export function registerVision(enabled: (tool: TVisionTool) => boolean): void {
  const modelDir = app.isPackaged
    ? join(process.resourcesPath, "models")
    : join(app.getAppPath(), "resources/models");

  let worker: UtilityProcess | undefined;

  const jobs = new Map<number, IJob>();

  let nextId = 0;

  function startWorker(): UtilityProcess {
    const child = utilityProcess.fork(join(__dirname, "inference.js"), [], {
      serviceName: "DeskHub 图像处理"
    });

    child.on("message", ({
      id, result, error
    }) => {
      const job = jobs.get(id);

      if (!job) {
        return;
      }

      jobs.delete(id);

      if (error) {
        job.reject(new Error(error));
      } else {
        job.resolve(result);
      }
    });
    child.on("exit", () => {
      for (const job of jobs.values()) {
        job.reject(new Error("图像处理已中断，请重试。"));
      }

      jobs.clear();
      worker = undefined;
    });

    return child;
  }

  function run(tool: TVisionTool, bytes: Uint8Array): Promise<TResult> {
    if (!enabled(tool)) {
      throw new Error("工具已停用");
    }

    validateImage(bytes);
    worker ??= startWorker();
    const child = worker;

    return new Promise<TResult>((resolve, reject) => {
      const id = ++nextId;

      child.postMessage({
        id,
        bytes,
        tool,
        modelDir
      });
      jobs.set(id, {
        resolve,
        reject
      });
    });
  }

  ipcMain.handle("ocr:recognize", (_event, bytes) => {
    return run("ocr", bytes);
  });
  ipcMain.handle("portrait:cutout", (_event, bytes) => {
    return run("id-photo", bytes);
  });
  app.on("before-quit", () => {
    return worker?.kill();
  });
}
