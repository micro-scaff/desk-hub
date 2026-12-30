import {
  unzipSync
} from "fflate";
import {
  PDFDocument
} from "pdf-lib";

import assert from "node:assert/strict";
import test from "node:test";

import {
  exportOffice,
  openDocument,
  pdfOutput
} from "@/shared/office/services";
import renderImages from "@/shared/office/services/renderImages";
import {
  exportPlan
} from "@/shared/office/utils";

const task = {
  signal: new AbortController().signal,
  progress: String
};

const options = {
  edge: 2400,
  format: "png",
  long: false,
  folder: false
};

function bridge(t, office) {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      deskHub: {
        office
      }
    }
  });

  t.after(() => {
    delete globalThis.window;
  });
}

async function documentItem(name = "季度报告.docx", range = "") {
  const pdf = await PDFDocument.create();

  for (const width of [
    300,
    400,
    500
  ]) {
    pdf.addPage([
      width,
      800
    ]);
  }

  return {
    id: crypto.randomUUID(),
    name,
    range,
    pages: 3,
    file: new File([
      await pdf.save()
    ], "季度报告.pdf")
  };
}

test("Office 上传支持新旧 Word 与 PPT，校验大小和格式，每个请求单独编号", async t => {
  const item = await documentItem();

  const pdf = new Uint8Array(await item.file.arrayBuffer());

  const ids = new Set();

  bridge(t, {
    convert(id, name, bytes) {
      assert.equal(ids.has(id), false);
      ids.add(id);
      assert.equal(new TextDecoder().decode(bytes), name);

      return pdf;
    }
  });

  await Promise.all([
    "示例.doc",
    "示例.DOCX",
    "演示.ppt",
    "演示.Pptx"
  ].map(async name => {
    const file = new File([
      name
    ], name);

    const ppt = name.startsWith("演示");

    const opened = await openDocument(file, ppt ? "PPT" : "Word", task.signal);

    assert.equal(opened.name, name);
    assert.equal(opened.pages, 3);
    assert.equal(opened.file.type, "application/pdf");
    assert.deepEqual(new Uint8Array(await opened.file.arrayBuffer()), pdf);
    await assert.rejects(openDocument(file, ppt ? "Word" : "PPT", task.signal), /请选择/);
  }));

  await assert.rejects(openDocument({
    name: "太大.docx",
    size: 100 * 1024 * 1024 + 1
  }, "Word", task.signal), /100 MB/);
  assert.equal(ids.size, 4);
});

test("取消排版只中止对应任务，迟到的转换结果不会导入", async t => {
  const controller = new AbortController();

  let id;

  const cancel = t.mock.fn();

  bridge(t, {
    convert(current) {
      id = current;
      controller.abort();

      return new Uint8Array();
    },
    cancel: async current => {
      cancel(current);
    }
  });
  await assert.rejects(openDocument(new File([
    "word"
  ], "演示.docx"), "Word", controller.signal), {
    name: "AbortError"
  });
  assert.equal(cancel.mock.callCount(), 1);
  assert.equal(cancel.mock.calls[0].arguments[0], id);
});

test("单个 Word 整份另存沿用排版结果，选页按输入页码顺序重组 PDF", async t => {
  const item = await documentItem();

  const save = t.mock.fn(() => {
    return true;
  });

  bridge(t, {
    save
  });

  assert.equal(await exportOffice([
    item
  ], pdfOutput, options, task), true);
  const [
    name,
    bytes
  ] = save.mock.calls[0].arguments;

  assert.equal(name, "季度报告.pdf");
  assert.deepEqual(bytes, new Uint8Array(await item.file.arrayBuffer()));
  await exportOffice([
    {
      ...item,
      range: "3,1,3"
    }
  ], pdfOutput, options, task);
  const pdf = await PDFDocument.load(save.mock.calls[1].arguments[1]);

  assert.deepEqual(pdf.getPages().map(page => {
    return page.getWidth();
  }), [
    500,
    300
  ]);
});

test("PPT 导出 PDF 复用预览排版结果，按所选幻灯片顺序输出", async t => {
  const item = await documentItem();

  const bytes = new Uint8Array(await item.file.arrayBuffer());

  const convert = t.mock.fn(() => {
    return bytes;
  });

  const save = t.mock.fn(() => {
    return true;
  });

  bridge(t, {
    convert,
    save
  });
  const opened = await openDocument(new File([
    "pptx"
  ], "产品介绍.pptx"), "PPT", task.signal);

  await exportOffice([
    opened
  ], pdfOutput, options, task);
  assert.deepEqual(save.mock.calls[0].arguments, [
    "产品介绍.pdf",
    bytes
  ]);

  opened.range = "3,1";
  await exportOffice([
    opened
  ], pdfOutput, options, task);
  const pdf = await PDFDocument.load(save.mock.calls[1].arguments[1]);

  assert.deepEqual(pdf.getPages().map(page => {
    return page.getWidth();
  }), [
    500,
    300
  ]);
  assert.equal(convert.mock.callCount(), 1);
});

test("批量 Word 可导出 ZIP，同名文件依次编号，每份独立选页", async t => {
  const save = t.mock.fn();

  bridge(t, {
    save
  });

  await exportOffice([
    await documentItem("报告.doc", "2"),
    await documentItem("报告.docx", "1-2")
  ], pdfOutput, options, task);
  const [
    name,
    bytes
  ] = save.mock.calls[0].arguments;

  assert.equal(name, "报告-文档.zip");
  const entries = unzipSync(bytes);

  assert.deepEqual(Object.keys(entries), [
    "报告.pdf",
    "报告 (2).pdf"
  ]);
  const first = await PDFDocument.load(entries["报告.pdf"]);

  const second = await PDFDocument.load(entries["报告 (2).pdf"]);

  assert.equal(first.getPageCount(), 1);
  assert.equal(second.getPageCount(), 2);
});

test("文件夹导出先校验全部页码，用户取消或写入失败后关闭会话", async t => {
  const beginFolder = t.mock.fn(() => {
    return "folder-id";
  });

  const endFolder = t.mock.fn();

  const write = t.mock.fn(() => {
    throw new Error("写入失败");
  });

  bridge(t, {
    beginFolder,
    endFolder,
    write
  });
  const items = [
    await documentItem("甲.docx"),
    await documentItem("乙.docx", "4")
  ];

  const run = () => {
    return exportOffice(items, pdfOutput, {
      ...options,
      folder: true
    }, task);
  };

  await assert.rejects(run(), /乙\.docx.*页码/);
  assert.equal(beginFolder.mock.callCount(), 0);
  items[1].range = "";
  await assert.rejects(run(), /写入失败/);
  assert.equal(write.mock.callCount(), 1);
  assert.equal(write.mock.calls[0].arguments[1], "甲.pdf");
  assert.deepEqual(endFolder.mock.calls[0].arguments, [
    "folder-id",
    false
  ]);

  beginFolder.mock.mockImplementation(() => {
    return null;
  });
  assert.equal(await run(), false);
  assert.equal(write.mock.callCount(), 1);
  assert.equal(endFolder.mock.callCount(), 1);
  beginFolder.mock.mockImplementation(() => {
    return "second-folder";
  });
  write.mock.mockImplementation(() => {
    return true;
  });
  assert.equal(await run(), true);
  assert.equal(write.mock.callCount(), 3);
  assert.deepEqual(endFolder.mock.calls[1].arguments, [
    "second-folder",
    true
  ]);
});

test("输出文件名过滤路径和设备名，中文长文件名保留后缀空间", () => {
  const plan = exportPlan([
    "../来源.docx",
    "NUL.doc",
    "demo.ppt",
    "DEMO.pptx",
    `${"中".repeat(120)}.docx`
  ].map(name => {
    return {
      name,
      range: "",
      pages: 1
    };
  }));

  assert.deepEqual(plan.slice(0, 4).map(item => {
    return item.stem;
  }), [
    "_来源",
    "_NUL",
    "demo",
    "DEMO (2)"
  ]);
  assert.ok(Buffer.byteLength(plan[4].stem) <= 200);
});

// 用画布的类型和像素尺寸替代真实编码结果，验证渲染和拼接过程。
function pagesFixture(t, sizes) {
  const draws = [];

  const document = {
    createElement() {
      const canvas = {
        getContext() {
          return {
            fillRect: t.mock.fn(),
            drawImage(_page, ...rect) {
              draws.push(rect);
            }
          };
        },
        toBlob(resolve, type) {
          resolve(new Blob([
            `${type} ${canvas.width}x${canvas.height}`
          ]));
        }
      };

      return canvas;
    }
  };

  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: document
  });

  t.after(() => {
    delete globalThis.document;
  });

  const outputs = [];

  return {
    draws,
    outputs,
    emit(suffix, bytes) {
      outputs.push([
        suffix,
        new TextDecoder().decode(bytes)
      ]);
    },
    pdf: {
      numPages: sizes.length,
      getPage(number) {
        const [
          width,
          height
        ] = sizes[number - 1];

        return {
          getViewport({
            scale
          }) {
            return {
              width: width * scale,
              height: height * scale
            };
          },
          cleanup: t.mock.fn(),
          render() {
            return {
              promise: Promise.resolve()
            };
          }
        };
      }
    }
  };
}

test("逐页图片保留原始页码、宽高比和指定分辨率，超清不受预览放大倍数限制", async t => {
  const {
    pdf, emit, outputs
  } = pagesFixture(t, [
    [
      640,
      360
    ],
    [
      300,
      400
    ]
  ]);

  await renderImages(pdf, [
    2,
    1
  ], {
    ...options,
    edge: 3840,
    format: "jpg"
  }, task, emit);
  assert.deepEqual(outputs, [
    [
      "-002.jpg",
      "image/jpeg 2880x3840"
    ],
    [
      "-001.jpg",
      "image/jpeg 3840x2160"
    ]
  ]);
});

test("长图按选页顺序等宽拼接，页面过多时自动缩小至画布范围", async t => {
  const {
    pdf, emit, draws, outputs
  } = pagesFixture(t, [
    [
      640,
      360
    ],
    [
      400,
      400
    ]
  ]);

  const long = {
    ...options,
    long: true
  };

  await renderImages(pdf, [
    2,
    1
  ], long, task, emit);
  assert.deepEqual(draws, [
    [
      0,
      0,
      2400,
      2400
    ],
    [
      0,
      2400,
      2400,
      1350
    ]
  ]);
  assert.deepEqual(outputs[0], [
    "-长图.png",
    "image/png 2400x3750"
  ]);

  const many = Array.from({
    length: 20
  }, () => {
    return 2;
  });

  await renderImages(pdf, many, long, task, emit);
  const [
    width,
    height
  ] = outputs[1][1].split(" ", 2)[1].split("x").map(Number);

  assert.ok(height <= 16_384 && height === width * 20);
  assert.ok(width * height <= 40_000_000);
});

test("长图计算考虑每页取整误差，拼接后的总像素仍在上限以内", async t => {
  const sizes = Array.from({
    length: 3
  }, () => {
    return [
      1000,
      916
    ];
  });

  const {
    pdf, emit, draws
  } = pagesFixture(t, sizes);

  await renderImages(pdf, [
    1,
    2,
    3
  ], {
    ...options,
    long: true,
    edge: 3840
  }, task, emit);

  const pixels = draws.reduce((sum, rect) => {
    return sum + rect[2] * rect[3];
  }, 0);

  assert.ok(pixels <= 40_000_000 && pixels > 39_000_000);
});

test("等待页面加载时取消导出，迟到的页面不再渲染且正常释放", async t => {
  const controller = new AbortController();

  const {
    pdf, emit
  } = pagesFixture(t, [
    [
      300,
      400
    ]
  ]);

  const page = pdf.getPage(1);

  const render = t.mock.method(page, "render");

  pdf.getPage = () => {
    controller.abort();

    return page;
  };

  await assert.rejects(renderImages(pdf, [
    1
  ], options, {
    ...task,
    signal: controller.signal
  }, emit), {
    name: "AbortError"
  });
  assert.equal(page.cleanup.mock.callCount(), 1);
  assert.equal(render.mock.callCount(), 0);
});

test("长图导出中页面渲染失败，释放拼接和单页画布", async t => {
  const {
    pdf, emit
  } = pagesFixture(t, [
    [
      300,
      400
    ]
  ]);

  const page = pdf.getPage(1);

  pdf.getPage = () => {
    return page;
  };

  page.render = () => {
    throw new Error("无法绘制");
  };

  const create = t.mock.method(document, "createElement");

  await assert.rejects(renderImages(pdf, [
    1
  ], {
    ...options,
    long: true
  }, task, emit), /无法绘制/);
  assert.equal(page.cleanup.mock.callCount(), 2);
  assert.equal(create.mock.callCount(), 2);

  for (const call of create.mock.calls) {
    assert.equal(call.result.width, 0);
  }
});
