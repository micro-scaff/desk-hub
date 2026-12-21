import assert from "node:assert/strict";
import {
  getEventListeners
} from "node:events";
import {
  registerHooks
} from "node:module";
import test from "node:test";
import {
  setImmediate
} from "node:timers/promises";

import previewPage from "@/shared/utils/pdf/previewPage";

const fake = `data:text/javascript,${encodeURIComponent(`
  export default "worker-url";
  export const Util = {};
  export const PDFWorker = { create: ({ port }) => port };
  export function getDocument({ worker }) { return worker.load(); }
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    return id.startsWith("pdfjs-dist") ? {
      shortCircuit: true,
      url: fake
    } : next(id, context);
  }
});

const {
  default: withPdf
} = await import("@/shared/utils/pdf/withPdf");

const {
  default: readPages
} = await import("@/modules/pdf/services/readPages");

loader.deregister();

const file = new File([
  "name"
], "test.pdf");

function fixture(t, load) {
  const destroyed = t.mock.fn();

  const stopped = t.mock.fn();

  const ports = [];

  class Worker extends EventTarget {
    destroy = destroyed;

    terminate = stopped;

    load = load;

    constructor() {
      super();
      ports.push(this);
    }
  }

  Object.defineProperties(globalThis, {
    document: {
      value: {
        baseURI: "file:///app/index.html"
      },
      configurable: true
    },
    Worker: {
      value: Worker,
      configurable: true
    }
  });
  t.after(() => {
    delete globalThis.Worker;
    delete globalThis.document;
  });

  return {
    destroyed,
    stopped,
    ports
  };
}

test("批量导出复用取消信号，每份 PDF 用完释放监听器和工作线程", async t => {
  const dispose = t.mock.fn();

  const {
    destroyed, stopped, ports
  } = fixture(t, () => {
    return {
      promise: Promise.resolve(1),
      destroy: dispose
    };
  });

  const {
    signal
  } = new AbortController();

  for (let i = 0; i < 12; i++) {
    // eslint-disable-next-line no-await-in-loop -- 模拟同一批次依次处理不同文件。
    assert.equal(await withPdf(file, signal, Number), 1);
  }

  assert.equal(getEventListeners(signal, "abort").length, 0);
  assert.equal(dispose.mock.callCount(), 12);
  assert.equal(destroyed.mock.callCount(), 12);
  assert.equal(stopped.mock.callCount(), 12);

  for (const port of ports) {
    assert.equal(getEventListeners(port, "error").length, 0);
  }
});

test("PDF.js 初始化抛错后仍关闭工作线程", async t => {
  const {
    destroyed, stopped
  } = fixture(t, () => {
    throw new Error("初始化失败");
  });

  await assert.rejects(withPdf(file, new AbortController().signal, Number), /初始化失败/);
  assert.equal(destroyed.mock.callCount(), 1);
  assert.equal(stopped.mock.callCount(), 1);
});

test("切换预览页时取消旧请求，迟到的页面不会开始渲染", async t => {
  const controller = new AbortController();

  const cleanup = t.mock.fn();

  const getViewport = t.mock.fn();

  fixture(t, () => {
    return {
      promise: Promise.resolve({
        getPage: () => {
          controller.abort();

          return {
            cleanup,
            getViewport
          };
        }
      }),
      destroy: t.mock.fn()
    };
  });
  await assert.rejects(previewPage(file, 1, controller.signal), {
    name: "AbortError"
  });
  assert.equal(getViewport.mock.callCount(), 0);
  assert.equal(cleanup.mock.callCount(), 1);
});

test("PDF.js 在销毁中报错时结束任务，不继续等待工作线程回执", {
  timeout: 2000
}, async t => {
  const {
    stopped, ports
  } = fixture(t, () => {
    return {
      promise: Promise.resolve(1),
      destroy: () => {
        ports[0].dispatchEvent(new Event("error"));

        return Promise.withResolvers().promise;
      }
    };
  });

  await assert.rejects(withPdf(file, new AbortController().signal, Number), /本地 PDF 解析器/);
  assert.equal(stopped.mock.callCount(), 1);
});

test("扫描页编码时取消，释放页面与画布且不再提交文字识别", async t => {
  const controller = new AbortController();

  const recognize = t.mock.fn();

  const cleanup = t.mock.fn();

  const canvas = {
    toBlob: callback => {
      controller.abort();
      callback(new Blob());
    }
  };

  const page = {
    getViewport: () => {
      return {
        width: 700,
        height: 900
      };
    },
    render: () => {
      return {
        promise: Promise.resolve()
      };
    },
    cleanup
  };

  fixture(t, () => {
    return {
      promise: Promise.resolve({
        getPage: () => {
          return page;
        }
      }),
      destroy: t.mock.fn()
    };
  });

  document.createElement = () => {
    return canvas;
  };

  Object.defineProperty(globalThis, "window", {
    value: {
      deskHub: {
        recognize
      }
    },
    configurable: true
  });
  t.after(() => {
    delete globalThis.window;
  });

  await assert.rejects(readPages(file, [
    1
  ], true, false, {
    signal: controller.signal,
    progress: t.mock.fn()
  }), {
    name: "AbortError"
  });
  await setImmediate();
  assert.equal(recognize.mock.callCount(), 0);
  assert.equal(cleanup.mock.callCount(), 1);
  assert.equal(canvas.width, 0);
});
