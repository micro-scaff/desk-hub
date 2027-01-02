/**
 * 验证 PDF 预览、批量导入和导出中的工作线程、页面及取消生命周期。
 */
import {
  unzipSync
} from "fflate";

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

import tableLayout from "@/modules/pdf/office/utils/tableLayout";
import {
  exportOffice,
  imageOutput,
  importDocuments,
  openDocument
} from "@/shared/office/services";
import {
  readSelection
} from "@/modules/pdf/services";
import previewPage from "@/shared/pdf/utils/previewPage";
import createPreviewDocument from "@/shared/pdf/utils/createPreviewDocument";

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
} = await import("@/shared/pdf/utils/withPdf");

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

test("预览连续翻页复用文档，空闲关闭后可重新打开，重复关闭只释放一次", async t => {
  t.mock.timers.enable({
    apis: [
      "setTimeout"
    ]
  });
  const item = renderedPages(t);

  const read = t.mock.method(item.file, "arrayBuffer");

  const preview = createPreviewDocument(item.file);

  const {
    signal
  } = new AbortController();

  assert.equal(read.mock.callCount(), 0);
  const first = await preview.render(1, signal);

  t.mock.timers.tick(10_000);
  const second = await preview.render(2, signal);

  assert.notEqual(first, second);
  assert.equal(read.mock.callCount(), 1);
  assert.equal(getEventListeners(signal, "abort").length, 0);
  t.mock.timers.tick(15_000);
  await setImmediate();
  await preview.render(1, signal);
  assert.equal(read.mock.callCount(), 2);
  preview.close();
  preview.close();
  await setImmediate();
  await preview.render(2, signal);
  assert.equal(read.mock.callCount(), 3);
  preview.close();
});

test("预览首屏尚未打开就翻页，取消旧页并复用正在打开的文档", async t => {
  const pending = Promise.withResolvers();

  const started = Promise.withResolvers();

  const {
    ports, stopped
  } = fixture(t, () => {
    started.resolve();

    return {
      promise: pending.promise,
      destroy: t.mock.fn()
    };
  });

  const preview = createPreviewDocument(file);

  const first = new AbortController();

  const old = preview.render(1, first.signal);

  await started.promise;
  first.abort();
  await assert.rejects(old, {
    name: "AbortError"
  });
  const next = preview.render(2, new AbortController().signal);

  const getPage = t.mock.fn(() => {
    return Promise.withResolvers().promise;
  });

  pending.resolve({
    getPage
  });
  await setImmediate();
  assert.equal(ports.length, 1);
  assert.equal(getPage.mock.callCount(), 1);
  assert.equal(getPage.mock.calls[0].arguments[0], 2);
  ports[0].dispatchEvent(new Event("error"));
  await assert.rejects(next, /本地 PDF 解析器/);
  assert.equal(stopped.mock.callCount(), 1);
  const reopened = preview.render(1, new AbortController().signal);

  await setImmediate();
  assert.equal(ports.length, 2);
  preview.close();
  await assert.rejects(reopened, {
    name: "AbortError"
  });
  await setImmediate();
  assert.equal(stopped.mock.callCount(), 2);
});

test("翻页取消正在绘制的任务，释放单页及画布且不关闭文档", async t => {
  const pending = Promise.withResolvers();

  const started = Promise.withResolvers();

  const cleanup = t.mock.fn();

  const cancel = t.mock.fn(() => {
    pending.reject(new Error("旧页停止绘制"));
  });

  const page = {
    getViewport: () => {
      return {
        width: 500,
        height: 600
      };
    },
    render: () => {
      started.resolve();

      return {
        promise: pending.promise,
        cancel
      };
    },
    cleanup
  };

  const {
    stopped
  } = fixture(t, () => {
    return {
      promise: Promise.resolve({
        getPage: () => {
          return page;
        }
      }),
      destroy: t.mock.fn()
    };
  });

  const canvas = {};

  document.createElement = () => {
    return canvas;
  };

  const preview = createPreviewDocument(file);

  const controller = new AbortController();

  const rendering = preview.render(1, controller.signal);

  await started.promise;
  controller.abort();
  await assert.rejects(rendering, {
    name: "AbortError"
  });
  await setImmediate();
  assert.equal(cancel.mock.callCount(), 1);
  assert.equal(cleanup.mock.callCount(), 1);
  assert.equal(canvas.width, 0);
  assert.equal(stopped.mock.callCount(), 0);
  preview.close();
  await setImmediate();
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
  ], true, {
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

function renderedPages(t) {
  fixture(t, () => {
    return {
      promise: Promise.resolve({
        numPages: 2,
        getPage() {
          return {
            getViewport() {
              return {
                width: 640,
                height: 480
              };
            },
            render() {
              return {
                promise: Promise.resolve()
              };
            },
            cleanup: t.mock.fn()
          };
        }
      }),
      destroy: t.mock.fn()
    };
  });

  document.createElement = () => {
    return {
      toBlob(resolve, type) {
        resolve(new Blob([
          type
        ]));
      }
    };
  };

  return {
    file,
    pages: 2
  };
}

test("同一份扫描件在文本中保留空白，Excel 才按空白分列，页码顺序不变", async t => {
  const item = renderedPages(t);

  const options = {
    scan: true,
    range: "2,1"
  };

  const task = {
    signal: new AbortController().signal,
    progress: t.mock.fn()
  };

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      deskHub: {
        recognize: (bytes, source) => {
          assert.ok(bytes instanceof Uint8Array);
          assert.equal(source, "pdf");

          return "部门   编号";
        }
      }
    }
  });
  t.after(() => {
    delete globalThis.window;
  });
  const text = await readSelection(item, options, task);

  const table = await readSelection(item, options, task, tableLayout);

  assert.equal(text[0].number, 2);
  assert.equal(table[1].number, 1);
  assert.deepEqual(text[0].rows[0], [
    "部门   编号"
  ]);
  assert.deepEqual(table[0].rows[0], [
    "部门",
    "编号"
  ]);
});

test("PDF 转图片直接读取原文件，同名文件独立选页并按原页码打包，无需排版引擎", async t => {
  renderedPages(t);
  const files = [
    new File([
      "first"
    ], "报告.PDF"),
    new File([
      "second"
    ], "报告.pdf")
  ];

  const task = {
    signal: new AbortController().signal,
    progress: t.mock.fn()
  };

  const items = [];

  const error = await importDocuments(files, "PDF", task, (item, first) => {
    assert.equal(first, items.length === 0);
    assert.equal(item.file, files[items.length]);
    assert.equal(item.pages, 2);
    assert.equal(item.range, "");
    items.push({
      ...item,
      range: first ? "2,1,2" : "1"
    });
  });

  assert.equal(error, "");
  assert.equal(items.length, 2);
  assert.notEqual(items[0].id, items[1].id);
  assert.match(task.progress.mock.calls[0].arguments[0], /读取 PDF/);
  const save = t.mock.fn(() => {
    return true;
  });

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      deskHub: {
        office: {
          save
        }
      }
    }
  });
  t.after(() => {
    delete globalThis.window;
  });
  assert.ok(await exportOffice(items, imageOutput, {
    format: "png",
    edge: 2400,
    folder: false,
    long: false
  }, task));
  assert.equal(save.mock.callCount(), 1);
  const [
    name,
    bytes
  ] = save.mock.calls[0].arguments;

  const images = unzipSync(bytes);

  assert.equal(name, "报告-图片.zip");
  assert.deepEqual(Object.keys(images), [
    "报告-002.png",
    "报告-001.png",
    "报告 (2)-001.png"
  ]);
  assert.equal(new TextDecoder().decode(images["报告-002.png"]), "image/png");
  assert.equal(getEventListeners(task.signal, "abort").length, 0);
});

test("PDF 转图片拒绝错误格式、空文件和超限文件，跳过损坏或需密码的文档", async t => {
  const {
    signal
  } = new AbortController();

  const errors = [
    "PasswordException",
    "InvalidPDFException"
  ];

  const {
    stopped
  } = fixture(t, () => {
    const name = errors.shift();

    return {
      promise: name ? Promise.reject(new DOMException("PDF 解析失败", name)) : Promise.resolve({
        numPages: 3
      }),
      destroy: t.mock.fn()
    };
  });

  await assert.rejects(openDocument(new File([
    "text"
  ], "test.docx"), "PDF", signal), /请选择 PDF/);
  await assert.rejects(openDocument(new File([], "empty.pdf"), "PDF", signal), /空/);
  await assert.rejects(openDocument({
    name: "large.pdf",
    size: 100 * 1024 * 1024 + 1
  }, "PDF", signal), /100 MB/);
  assert.equal(stopped.mock.callCount(), 0);
  await assert.rejects(openDocument(file, "PDF", signal), /密码/);
  const accept = t.mock.fn();

  const issue = await importDocuments([
    file,
    new File([
      "valid"
    ], "ok.pdf")
  ], "PDF", {
    signal,
    progress: t.mock.fn()
  }, accept);

  assert.match(issue, /test.pdf.*完整/);
  assert.equal(accept.mock.callCount(), 1);
  const [
    item,
    first
  ] = accept.mock.calls[0].arguments;

  assert.equal(item.name, "ok.pdf");
  assert.equal(item.pages, 3);
  assert.ok(first);
  assert.equal(stopped.mock.callCount(), 3);
  assert.equal(getEventListeners(signal, "abort").length, 0);
});

test("PDF 转图片读取页数时取消，终止解析且不再加入后续文档", async t => {
  const controller = new AbortController();

  const pending = Promise.withResolvers();

  const started = Promise.withResolvers();

  const {
    stopped
  } = fixture(t, () => {
    started.resolve();

    return {
      promise: pending.promise,
      destroy: t.mock.fn()
    };
  });

  const accept = t.mock.fn();

  const reading = importDocuments([
    file,
    file
  ], "PDF", {
    signal: controller.signal,
    progress: t.mock.fn()
  }, accept);

  await started.promise;
  controller.abort();
  await assert.rejects(reading, {
    name: "AbortError"
  });
  pending.resolve({
    numPages: 5
  });
  await setImmediate();
  assert.equal(accept.mock.callCount(), 0);
  assert.equal(stopped.mock.callCount(), 1);
});

test("Word、PPT 和 PDF 转图片共用的导出流程按选页生成对应后缀和格式", async t => {
  const item = renderedPages(t);

  const outputs = [];

  await imageOutput.render(item, [
    2,
    1
  ], {
    format: "jpg",
    edge: 1600,
    long: false
  }, {
    signal: new AbortController().signal,
    progress: t.mock.fn()
  }, (suffix, bytes) => {
    assert.equal(new TextDecoder().decode(bytes), "image/jpeg");
    outputs.push(suffix);
  });
  assert.deepEqual(outputs, [
    "-002.jpg",
    "-001.jpg"
  ]);
});
