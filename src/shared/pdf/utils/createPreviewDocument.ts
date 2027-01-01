/**
 * 管理一个可见预览的 PDF.js 文档，翻页时只取消单页任务。
 */
import type {
  PDFDocumentProxy
} from "pdfjs-dist";

import previewPage from "./previewPage";

interface IPreviewDocument {
  render: (page: number, signal: AbortSignal) => Promise<HTMLCanvasElement>;
  close: () => void;
}

/**
 * 等待同一份文件的首次解析，由 withPdf 统一处理取消、工作线程异常和最终释放。
 * @param file 当前预览文件。
 * @param controller 控制整份文档的生命周期，独立于单次翻页信号。
 * @returns 解析完成后的文档；异常时同步通知正在等待页面的任务。
 */
function openDocument(file: File, controller: AbortController): Promise<PDFDocumentProxy> {
  const {
    signal
  } = controller;

  return new Promise((resolve, reject) => {
    import("./withPdf").then(({
      default: withPdf
    }) => {
      return withPdf(file, signal, pdf => {
        resolve(pdf);

        // 文档在预览期间保持打开，关闭后由 withPdf 销毁解析器。
        return new Promise<void>(done => {
          signal.addEventListener("abort", () => {
            done();
          }, {
            once: true
          });
        });
      });
    }).catch(error => {
      controller.abort(error);
      reject(error);
    });
  });
}

/**
 * 按需打开当前文档，连续翻页共享打开任务，空闲时释放解析器且不缓存多页画布。
 * @param file 预览来源文件。
 * @returns 单页渲染方法和可重复调用的关闭方法。
 */
export default function createPreviewDocument(file: File): IPreviewDocument {
  let current: {
    controller: AbortController;
    ready: Promise<PDFDocumentProxy>;
  } | undefined;

  let idle: ReturnType<typeof setTimeout> | undefined;

  let latest: AbortController | undefined;

  /**
   * 关闭当前文档并清理空闲定时器，再次显示时可重新按需打开。
   * @returns {void} 无返回值。
   */
  function close(): void {
    clearTimeout(idle);
    current?.controller.abort();
    current = undefined;
    latest = undefined;
  }

  return {
    close,

    /**
     * 在文档和当前页均有效时绘制预览，取消后不等待旧页面返回。
     * @param page 从一开始的页码。
     * @param signal 此次翻页的取消信号。
     * @returns 当前页预览画布。
     */
    async render(page, signal) {
      signal.throwIfAborted();
      clearTimeout(idle);

      if (!current || current.controller.signal.aborted) {
        const controller = new AbortController();

        current = {
          controller,
          ready: openDocument(file, controller)
        };
      }

      const lifetime = current.controller.signal;

      const request = new AbortController();

      latest = request;
      const canceled = new Promise<never>((_resolve, reject) => {

        // Electron 22 不支持 AbortSignal.any，完成时主动移除两处监听。
        for (const source of [
          lifetime,
          signal
        ]) {
          source.addEventListener("abort", () => {
            request.abort(source.reason);
            reject(source.reason);
          }, {
            signal: request.signal
          });
        }
      });

      try {
        const loaded = current.ready.then(pdf => {
          return previewPage(pdf, page, request.signal);
        });

        return await Promise.race([
          loaded,
          canceled
        ]);
      } finally {
        request.abort();

        if (latest === request) {
          latest = undefined;

          if (lifetime.aborted) {
            current = undefined;
          } else {
            idle = setTimeout(close, 15_000);
          }
        }
      }
    }
  };
}
