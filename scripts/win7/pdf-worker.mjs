// Worker 与页面不共享全局对象。PDF.js 的兼容构建也需要这些较新的基础方法。
import "core-js/actual/array/to-spliced";
import "core-js/actual/array-buffer/transfer-to-fixed-length";
import "core-js/actual/promise/with-resolvers";
import "pdfjs-dist/legacy/build/pdf.worker.min.mjs";
