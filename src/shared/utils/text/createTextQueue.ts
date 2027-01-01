/**
 * 为每个文字工作区复用一个本地线程，连续编辑只保留正在处理和最后一次请求。
 */
import type ITextJob from "./ITextJob";
import type ITextResult from "./ITextResult";

interface ITask {
  job: ITextJob;
  complete: (result?: ITextResult) => void;
}

interface ITextQueue {
  submit: (task: ITask) => void;
  close: () => void;
}

/**
 * 串行调度大文本，避免连续键入时反复克隆、处理已作废的原文。
 * @param createWorker 按需创建工作线程的工厂。
 * @returns 支持提交最新任务和释放全部资源的队列。
 */
export default function createTextQueue(createWorker: () => Worker): ITextQueue {
  let worker: Worker | undefined;

  let running: ITask | undefined;

  let waiting: ITask | undefined;

  let idle: ReturnType<typeof setTimeout> | undefined;

  /**
   * 清空队列，并使已经发出的结果失效。
   * @returns {void} 无返回值。
   */
  function close(): void {
    clearTimeout(idle);
    worker?.terminate();
    worker = undefined;
    running = undefined;
    waiting = undefined;
  }

  /**
   * 线程不可用时仅让最新输入回退到本地同步处理。
   * @returns {void} 无返回值。
   */
  function fail(): void {
    const latest = waiting ?? running;

    close();
    latest?.complete();
  }

  /**
   * 为新线程绑定回调，关闭后忽略同一线程迟到的消息。
   * @returns 已绑定结果和异常处理的线程。
   */
  function start(): Worker {
    const source = createWorker();

    source.addEventListener("message", (event: MessageEvent<ITextResult | undefined>) => {
      if (worker !== source || !running) {
        return;
      }

      const task = running;

      running = undefined;

      if (waiting) {
        const next = waiting;

        waiting = undefined;
        submit(next);
      } else {
        idle = setTimeout(close, 10_000);
        task.complete(event.data);
      }
    });

    /**
     * 忽略上一个线程被释放后才传回的异常。
     * @returns {void} 无返回值。
     */
    function handleError(): void {
      if (worker === source) {
        fail();
      }
    }

    source.addEventListener("error", handleError);
    source.addEventListener("messageerror", handleError);

    return source;
  }

  /**
   * 线程空闲时立即派发，否则替换尚未开始的请求。
   * @param task 当前输入及其结果接收函数。
   * @returns {void} 无返回值。
   */
  function submit(task: ITask): void {
    if (running) {
      waiting = task;

      return;
    }

    clearTimeout(idle);
    running = task;

    try {
      worker ??= start();
      worker.postMessage(task.job);
    } catch {
      fail();
    }
  }

  return {
    submit,
    close
  };
}
