import {
  getDocument,
  PDFWorker
} from "pdfjs-dist";
import type {
  PDFDocumentProxy
} from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

/**
 * 使用本地 PDF.js 工作线程打开文档，在读取完成、取消或失败后释放线程。
 * @param file 待解析的 PDF 文件。
 * @param signal 用于中止解析或读取的取消信号。
 * @param read 在文档打开期间执行的异步读取操作。
 * @returns 读取回调产生的结果。
 */
export default async function withPdf<T>(file: File, signal: AbortSignal, read: (pdf: PDFDocumentProxy) => Promise<T>): Promise<T> {
  signal.throwIfAborted();
  const data = await file.arrayBuffer();

  signal.throwIfAborted();

  // 本地 worker 直接读取构建资源，避免 file: 页面被当作跨域地址并转入外部脚本。
  const port = new Worker(workerUrl, {
    type: "module"
  });

  const lifetime = new AbortController();

  let worker: PDFWorker | undefined;

  try {
    worker = PDFWorker.create({
      port
    });
    const loading = getDocument({
      data,
      worker,
      disableWorkerRendering: true,
      useWorkerFetch: false,
      useWasm: true,
      cMapUrl: new URL("pdfjs/cmaps/", document.baseURI).href,
      standardFontDataUrl: new URL("pdfjs/standard_fonts/", document.baseURI).href,
      wasmUrl: new URL("pdfjs/wasm/", document.baseURI).href,
      iccUrl: new URL("pdfjs/iccs/", document.baseURI).href
    });

    const listeners = {
      signal: lifetime.signal
    };

    const canceled = new Promise<never>((_resolve, reject) => {
      signal.addEventListener("abort", () => {
        reject(signal.reason);
      }, listeners);
    });

    let failed = false;

    const broken = new Promise<never>((_resolve, reject) => {
      function fail(): void {
        failed = true;
        reject(new Error("无法加载本地 PDF 解析器，请重新启动应用。"));
      }

      port.addEventListener("error", fail, listeners);
      port.addEventListener("messageerror", fail, listeners);
    });

    try {
      return await Promise.race([
        loading.promise.then(pdf => {
          signal.throwIfAborted();

          return read(pdf);
        }),
        canceled,
        broken
      ]);
    } finally {

      // 即使在等待销毁回执时工作线程才报错，也必须结束等待。
      if (!failed) {
        await Promise.race([
          loading.destroy(),
          broken
        ]);
      }
    }
  } finally {

    // 一次批量导出共用同一个取消信号，逐份文件移除监听，避免保留先前的解析任务。
    lifetime.abort();
    worker?.destroy();
    port.terminate();
  }
}
