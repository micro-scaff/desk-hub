import {
  registerHooks
} from "node:module";
import {
  after
} from "node:test";

import {
  loadPdf
} from "@/modules/pdf/services";

// Node 中仅替换导入时依赖浏览器工作线程的读页操作，文件校验和队列构建走正式入口。
const loader = registerHooks({
  resolve(id, context, next) {
    return id === "@/shared/pdf/utils/withPdf" ? {
      shortCircuit: true,
      url: import.meta.url
    } : next(id, context);
  }
});

after(() => {
  loader.deregister();
});

export default async function withPdf(file, signal, read) {
  const pdf = await loadPdf(file);

  signal.throwIfAborted();

  return read({
    numPages: pdf.getPageCount()
  });
}
