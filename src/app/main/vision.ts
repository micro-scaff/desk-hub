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

interface IRequest extends IJob {
  bytes: Uint8Array;
}

/**
 * 每个工具同时只执行一次推理。连续换图时只保留最后一个等待中的请求。
 * @param channel 工具对应的图像处理通道。
 * @param processImage 将图片字节交给模型处理的异步函数。
 * @returns {void} 无返回值。
 */
function registerChannel(channel: string, processImage: (bytes: Uint8Array) => Promise<TResult>): void {
  let running = false;

  let pending: IRequest | undefined;

  async function start(request: IRequest): Promise<void> {
    running = true;

    try {
      request.resolve(await processImage(request.bytes));
    } catch (error) {
      request.reject(error instanceof Error ? error : new Error("图像处理失败。"));
    } finally {
      running = false;
      const next = pending;

      pending = undefined;

      if (next) {
        void start(next);
      }
    }
  }

  ipcMain.handle(channel, (_event, bytes: Uint8Array) => {
    validateImage(bytes);

    return new Promise<TResult>((resolve, reject) => {
      const request = {
        bytes,
        resolve,
        reject
      };

      if (running) {
        pending?.reject(new Error("已切换到更新的图片。"));
        pending = request;
      } else {
        void start(request);
      }
    });
  });
}

/**
 * 注册图像推理请求并按需启动模型工作进程。
 * @param enabled 检查目标工具是否已启用的函数。
 * @returns {void} 无返回值。
 */
export function registerVision(enabled: (tool: TVisionTool) => boolean): void {
  const modelDir = app.isPackaged
    ? join(process.resourcesPath, "models")
    : join(app.getAppPath(), "resources/models");

  let worker: UtilityProcess | undefined;

  let quitting = false;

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

    // 子进程异常退出时结束所有未完成的请求，下次调用时再启动新进程。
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
    if (quitting || !enabled(tool)) {
      throw new Error("工具已停用");
    }

    worker ??= startWorker();
    const child = worker;

    return new Promise<TResult>((resolve, reject) => {

      // 两个工具复用一个进程，结果可能乱序返回，必须按请求编号匹配。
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

  registerChannel("ocr:recognize", bytes => {
    return run("ocr", bytes);
  });
  registerChannel("portrait:cutout", bytes => {
    return run("id-photo", bytes);
  });
  app.on("before-quit", () => {
    quitting = true;

    return worker?.kill();
  });
}
