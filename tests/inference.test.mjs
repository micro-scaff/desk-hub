import assert from "node:assert/strict";
import {
  join
} from "node:path";
import test from "node:test";

test("32 位 Windows 使用本地 WASM 完成文字检测、文字识别和人像分割", async t => {
  t.mock.property(process, "platform", "win32");
  t.mock.property(process, "arch", "ia32");

  const {
    inferImage
  } = await import("@/shared/inference");

  async function checkModel(name, height, order, length) {
    const path = join(import.meta.dirname, "../resources/models", name);

    const output = await inferImage(path, {
      data: new Uint8Array(64 * height * 3),
      info: {
        width: 64,
        height
      }
    }, {
      order
    });

    assert.equal(output.length, length, name);
    assert.ok(output.every(value => {
      return Number.isFinite(value);
    }), name);
  }

  await checkModel("ch_PP-OCRv4_det_infer.onnx", 64, "bgr", 64 * 64);

  // 宽度为 64 的文字行对应 8 个时间步，每步输出 6625 个字符类别的概率。
  await checkModel("ch_PP-OCRv4_rec_infer.onnx", 48, "bgr", 8 * 6625);
  await checkModel("modnet.onnx", 64, "rgb", 64 * 64);
});
