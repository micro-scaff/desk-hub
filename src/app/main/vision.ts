/**
 * 调度离线图片推理，共用一个按需启动、空闲回收的模型进程。
 */
import {
  app,
  utilityProcess
} from "electron";
import type {
  UtilityProcess
} from "electron";

import {
  join
} from "node:path";

import registerChannel from "./registerVisionChannel";

type TVisionTool = "ocr" | "id-photo";
type TResult = string | Uint8Array;
interface IJob {
  resolve: (value: TResult) => void;
  reject: (error: Error) => void;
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

  let idle: NodeJS.Timeout | undefined;

  let quitting = false;

  const jobs = new Map<number, IJob>();

  let nextId = 0;

  /**
   * 空闲五分钟后释放模型。终止失败时保留引用，避免遗留进程并重复加载模型。
   * @param child 刚完成任务或未能提交请求的进程。
   * @returns {void} 无返回值。
   */
  function releaseLater(child: UtilityProcess): void {
    if (quitting || child !== worker || jobs.size > 0) {
      return;
    }

    clearTimeout(idle);
    idle = setTimeout(() => {
      if (worker !== child || jobs.size > 0) {
        return;
      }

      if (!child.kill()) {
        releaseLater(child);
      } else if (worker === child) {
        worker = undefined;
      }
    }, 300_000);
    idle.unref();
  }

  /**
   * 创建独立推理进程，隔离已回收进程迟到的退出事件。
   * @returns 共用的推理进程。
   */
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
      releaseLater(child);

      if (error) {
        job.reject(new Error(error));
      } else {
        job.resolve(result);
      }
    });

    // 子进程异常退出时结束所有未完成的请求，下次调用时再启动新进程。
    child.on("exit", () => {
      if (worker !== child) {
        return;
      }

      clearTimeout(idle);

      for (const job of jobs.values()) {
        job.reject(new Error("图像处理已中断，请重试。"));
      }

      jobs.clear();
      worker = undefined;
    });

    return child;
  }

  /**
   * 复用活跃的模型，并在发送失败时恢复空闲回收。
   * @param tool 目标工具。
   * @param bytes 待处理的图片。
   * @returns 文本或抠图结果。
   */
  function run(tool: TVisionTool, bytes: Uint8Array): Promise<TResult> {
    if (quitting || !enabled(tool)) {
      throw new Error("工具已停用");
    }

    clearTimeout(idle);
    worker ??= startWorker();
    const child = worker;

    return new Promise<TResult>((resolve, reject) => {

      // 两个工具复用一个进程，结果可能乱序返回，必须按请求编号匹配。
      const id = ++nextId;

      jobs.set(id, {
        resolve,
        reject
      });

      try {
        child.postMessage({
          id,
          bytes,
          tool,
          modelDir
        });
      } catch (error) {
        jobs.delete(id);
        releaseLater(child);
        reject(error);
      }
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
    clearTimeout(idle);

    return worker?.kill();
  });
}
