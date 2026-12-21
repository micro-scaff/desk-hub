import {
  getDocument,
  PDFWorker
} from "pdfjs-dist";
import type {
  PDFDocumentProxy
} from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

export default async function withPdf<T>(file: File, signal: AbortSignal, read: (pdf: PDFDocumentProxy) => Promise<T>): Promise<T> {
  signal.throwIfAborted();
  const data = await file.arrayBuffer();

  signal.throwIfAborted();

  // 本地 worker 直接读取构建资源，避免 file: 页面被当作跨域地址并转入外部脚本。
  const port = new Worker(workerUrl, {
    type: "module"
  });

  const worker = PDFWorker.create({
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

  let failed = false;

  const interrupt = new Promise<never>((_resolve, reject) => {
    signal.addEventListener("abort", () => {
      reject(signal.reason);
    }, {
      once: true
    });
    port.addEventListener("error", () => {
      failed = true;
      reject(new Error("无法加载本地 PDF 解析器，请重新启动应用。"));
    }, {
      once: true
    });
  });

  try {
    return await Promise.race([
      loading.promise.then(pdf => {
        return read(pdf);
      }),
      interrupt
    ]);
  } finally {
    try {

      // 脚本加载失败时，等待解析端的清理确认会导致任务一直无法退出。
      if (!failed) {
        await loading.destroy();
      }
    } finally {
      worker.destroy();
      port.terminate();
    }
  }
}
