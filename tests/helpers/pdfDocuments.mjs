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

/**
 * 以真实 PDF 的页数模拟文档读取，处理前检查取消信号。
 * @param file 测试用 PDF 文件。
 * @param signal 本次读取的取消信号。
 * @param read 接收页数信息的测试回调。
 * @returns 读取回调返回的处理结果。
 */
export default async function withPdf(file, signal, read) {
  const pdf = await loadPdf(file);

  signal.throwIfAborted();

  return read({
    numPages: pdf.getPageCount()
  });
}
