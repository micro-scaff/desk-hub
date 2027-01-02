/**
 * 验证文档导出取消、图像解码异常、名单脱敏和长链接处理的边界行为。
 */
import assert from "node:assert/strict";
import test from "node:test";

import cards from "@/modules/id-layout/utils/cards";
import watermarkPdf from "@/modules/pdf/watermark/services/watermarkPdf";
import stitch from "@/modules/stitch/utils/stitch";
import extractFields from "@/modules/text-extract/services/extractFields";
import maskFields from "@/modules/text-mask/services/maskFields";
import renderImages from "@/shared/office/services/renderImages";

/**
 * 记录一次性画布和当前页，不依赖真实窗口或用户文件。
 * @param t 当前用例的测试上下文。
 * @returns 创建的画布与用于模拟 PDF 页面的对象。
 */
function fixture(t) {
  const canvas = {
    getContext: () => {
      return {
        fillRect: t.mock.fn()
      };
    }
  };

  /**
   * 提供测试页面的固定纸张和裁剪区域。
   * @returns 从原点开始的页面矩形。
   */
  const box = () => {
    return {
      x: 0,
      y: 0,
      width: 600,
      height: 800
    };
  };

  const page = {
    getMediaBox: box,
    getCropBox: box,
    getViewport: box,
    getRotation: () => {
      return {
        angle: 0
      };
    },
    cleanup: t.mock.fn(),
    drawImage: t.mock.fn()
  };

  Object.assign(globalThis, {
    document: {
      createElement: () => {
        return canvas;
      }
    }
  });
  t.after(() => {
    delete globalThis.document;
    delete globalThis.createImageBitmap;
  });

  return {
    canvas,
    page
  };
}

test("导出图片时取消当前 PDF 绘制，立即停止当前页且不写出结果", async t => {
  const {
    canvas, page
  } = fixture(t);

  const controller = new AbortController();

  const started = Promise.withResolvers();

  const pending = Promise.withResolvers();

  const cancel = t.mock.fn(() => {
    pending.reject(new Error("已中止绘制"));
  });

  page.render = () => {
    started.resolve();

    return {
      promise: pending.promise,
      cancel
    };
  };

  const result = renderImages({
    numPages: 1,
    getPage: () => {
      return page;
    }
  }, [
    1
  ], {
    edge: 2400,
    format: "png"
  }, {
    signal: controller.signal,
    progress: String
  }, assert.fail);

  await started.promise;
  controller.abort();
  pending.resolve();
  await assert.rejects(result, {
    name: "AbortError"
  });
  assert.equal(cancel.mock.callCount(), 1);
  assert.equal(page.cleanup.mock.callCount(), 1);
  assert.equal(canvas.width, 0);
});

test("最后一张水印编码期间取消，不再将图层嵌入 PDF 或保存文档", async t => {
  const {
    canvas, page
  } = fixture(t);

  const controller = new AbortController();

  canvas.toBlob = done => {
    controller.abort();
    done(new Blob([
      "水印"
    ]));
  };

  const pdf = {
    getPage: () => {
      return page;
    },
    embedPng: t.mock.fn(),
    save: t.mock.fn()
  };

  await assert.rejects(watermarkPdf(pdf, [
    1
  ], {}, {
    signal: controller.signal,
    progress: String
  }), {
    name: "AbortError"
  });
  assert.equal(canvas.width, 0);
  assert.equal(pdf.embedPng.mock.callCount(), 0);
  assert.equal(pdf.save.mock.callCount(), 0);
});

for (const render of [
  cards,
  stitch
]) {
  test(`${render.name} 已取消时不解码，解码期间取消时回收位图和输出画布`, async t => {
    const {
      canvas
    } = fixture(t);

    const controller = new AbortController();

    const close = t.mock.fn();

    const decode = t.mock.fn(async () => {
      controller.abort();

      return {
        close
      };
    });

    Object.assign(globalThis, {
      createImageBitmap: decode
    });

    /**
     * 以同一取消信号执行一次证件排版或拼接。
     * @returns 本次合成的画布任务。
     */
    const run = () => {
      return render([
        {
          width: 300,
          height: 400,
          blob: new Blob()
        }
      ], render === cards ? "" : {
        direction: "vertical",
        scale: 100,
        gap: 0
      }, controller.signal);
    };

    await assert.rejects(run(), {
      name: "AbortError"
    });
    assert.equal(close.mock.callCount(), 1);
    assert.equal(canvas.width, 0);
    await assert.rejects(run(), {
      name: "AbortError"
    });
    assert.equal(decode.mock.callCount(), 1);
  });
}

test("CSV 带引号的中文姓名仍按名单脱敏，保留引号、表头与原始换行", () => {
  const options = new Set([
    "name"
  ]);

  const list = "\"姓名\",\"部门\"\r\n\"张三\",\"李四\"\r\n王五,赵六";

  assert.equal(maskFields(list, options).output, "\"姓名\",\"部门\"\r\n\"张*\",\"李*\"\r\n王*,赵*");
  options.add("all");
  assert.equal(maskFields(list, options).output, "\"姓名\",\"部门\"\r\n\"**\",\"**\"\r\n**,**");
});

test("网址只去除尾部标点，保留正文内的连续标点和后续参数", () => {
  const address = `https://example.org/?list=${",".repeat(20_000)}end`;

  const result = extractFields(`${address}...!?,;\nhttps://example.org/a.`, new Set([
    "url"
  ]));

  assert.equal(result.output, `${address}\nhttps://example.org/a`);
});
