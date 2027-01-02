/**
 * 使用独立的模拟推理进程检查空闲回收、并发、发送失败与退出竞态。
 */
import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import {
  registerHooks
} from "node:module";
import test from "node:test";

const fake = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const app = Object.assign(new EventEmitter(), {getAppPath: () => "/app"});
  export const handlers = new Map();
  export const ipcMain = {handle: (key, run) => handlers.set(key, run)};
  export const ipcRenderer = {invoke: (key, ...args) => handlers.get(key)(null, ...args)};
  export const utilityProcess = {};
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    return id === "electron" ? {
      url: fake,
      shortCircuit: true
    } : next(id, context);
  }
});

const {
  registerVision
} = await import("@/app/main/vision");

const {
  default: registerChannel
} = await import("@/app/main/registerVisionChannel");

const {
  default: data
} = await import("@/app/preload/data");

loader.deregister();

const {
  app, handlers, utilityProcess
} = await import(fake);

/**
 * 按通道调用视图层共用的测试入口。
 * @param name OCR 或证件照通道。
 * @returns 处理单字节模拟图片的请求。
 */
function call(name) {
  return handlers.get(name)(null, Uint8Array.of(1));
}

test("连续换图只替换独立 OCR 的旧请求，排队的 PDF 扫描页仍按顺序处理", async () => {
  const gate = Promise.withResolvers();

  const order = [];

  registerChannel("ocr:recognize", async bytes => {
    order.push(bytes[0]);
    await gate.promise;

    return String(bytes[0]);
  });
  const results = Promise.allSettled([
    data.recognize(Uint8Array.of(1)),
    data.recognize(Uint8Array.of(2), "pdf"),
    data.recognize(Uint8Array.of(3)),
    data.recognize(Uint8Array.of(4))
  ]);

  assert.deepEqual(order, [
    1
  ]);
  gate.resolve();
  const [
    first,
    pdf,
    replaced,
    latest
  ] = await results;

  assert.equal(first.value, "1");
  assert.equal(pdf.value, "2");
  assert.match(replaced.reason.message, /已切换/u);
  assert.equal(latest.value, "4");
  assert.deepEqual(order, [
    1,
    2,
    4
  ]);
});

test("正在处理的图片识别失败后，两个来源的等待请求仍会继续", async () => {
  registerChannel("ocr:recognize", async bytes => {
    if (bytes[0] === 1) {
      throw new Error("识别失败");
    }

    return String(bytes[0]);
  });
  const first = data.recognize(Uint8Array.of(1), "pdf");

  const image = data.recognize(Uint8Array.of(2));

  const page = data.recognize(Uint8Array.of(3), "pdf");

  await Promise.all([
    assert.rejects(first, /识别失败/u),
    assert.doesNotReject(image),
    assert.doesNotReject(page)
  ]);
});

test("OCR 与证件照共享空闲时间，旧进程退出不影响新请求，发送失败可重试", async t => {
  Object.defineProperty(globalThis, "__dirname", {
    configurable: true,
    value: import.meta.dirname
  });
  t.after(() => {
    delete globalThis.__dirname;
  });
  t.mock.timers.enable({
    apis: [
      "setTimeout"
    ]
  });
  const children = [];

  utilityProcess.fork = () => {

    // eslint-disable-next-line unicorn/prefer-event-target -- 与 Electron 的 UtilityProcess 事件接口一致。
    const child = new EventEmitter();

    child.postMessage = t.mock.fn();
    child.kill = t.mock.fn(() => {
      return true;
    });
    children.push(child);

    return child;
  };

  registerVision(() => {
    return true;
  });

  const text = call("ocr:recognize");

  const photo = call("portrait:cutout");

  const [
    first
  ] = children;

  assert.equal(children.length, 1);
  first.emit("message", {
    id: 1,
    result: "文字"
  });
  assert.equal(await text, "文字");
  t.mock.timers.tick(360_000);
  assert.equal(first.kill.mock.callCount(), 0);
  first.emit("message", {
    id: 2,
    result: Uint8Array.of(1)
  });
  await photo;
  t.mock.timers.tick(299_999);
  assert.equal(first.kill.mock.callCount(), 0);
  const again = call("ocr:recognize");

  t.mock.timers.tick(100);
  assert.equal(first.kill.mock.callCount(), 0);
  first.emit("message", {
    id: 3,
    error: "推理失败"
  });
  await assert.rejects(again, /推理失败/u);
  first.kill.mock.mockImplementationOnce(() => {
    return false;
  });
  t.mock.timers.tick(300_000);
  assert.equal(first.kill.mock.callCount(), 1);
  const retry = call("ocr:recognize");

  assert.equal(children.length, 1);
  first.emit("message", {
    id: 4,
    result: "重用"
  });
  assert.equal(await retry, "重用");
  t.mock.timers.tick(300_000);
  assert.equal(first.kill.mock.callCount(), 2);
  const next = call("ocr:recognize");

  const second = children.at(-1);

  first.emit("exit");
  second.emit("message", {
    id: 5,
    result: "新任务"
  });
  assert.equal(await next, "新任务");
  second.postMessage.mock.mockImplementationOnce(() => {
    throw new Error("发送失败");
  });
  await assert.rejects(call("ocr:recognize"), /发送失败/u);
  t.mock.timers.tick(300_000);
  assert.equal(second.kill.mock.callCount(), 1);
  const interrupted = call("portrait:cutout");

  app.emit("before-quit");
  assert.equal(children[2].kill.mock.callCount(), 1);
  children[2].emit("exit");
  await assert.rejects(interrupted, /中断/u);
  await assert.rejects(call("ocr:recognize"), /停用/u);
});
