/**
 * 使用实际截图调度与保存逻辑，模拟取屏及窗口，覆盖完成、取消和失败交付。
 */
import sharp from "sharp";

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {
  registerHooks
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

import config from "@/modules/screenshot/main/output/config";

const fake = `data:text/javascript,${encodeURIComponent(`
  import {EventEmitter} from "node:events";
  export const app = new EventEmitter();
  export const screen = {getCursorScreenPoint:()=>({x:0,y:0}),getDisplayNearestPoint:()=>({id:1})};
  export const dialog = {showMessageBox:async()=>({response:0})};
  export const shell = {};
  export const state = {};
  export const needsPermission = () => false;
  export const takeScreens = async options => {
    state.frames.push(options);
    return [];
  };
  export const requestPermission = async () => {};
  export const watchDisplays = () => () => {};
  export const registerPins = () => {};
  export const registerActions = () => {};
  export const restoreMain = () => {state.restores++;};
  export const timing = () => () => {};
  export const pool = () => ({
    take(){},
    prepare(split){
      state.split = split;
      state.prepared.push(Boolean(state.frames.at(-1) && !state.frames.at(-1).signal.aborted));
    },
    clear(){}
  });
  export const plan = () => ({begin(){},prepare:v=>v,confirm(){},reset(){}});
  export const createOverlays = (_, shown) => ({
    show:async pending => {await pending; shown(); return state.result;},
    frame(){},
    finish(){}
  });
  export const selection = () => ({reset(){},select(){},async finish(pending,run,signal){
    await pending;
    return state.selected ? run({}, {x:0,y:0,width:16,height:16}, signal) : undefined;
  }});
`)}`;

const defaults = {
  "./overlayPool": "pool",
  "./registerActions": "registerActions",
  "./screens/capturePlan": "plan",
  "./screens/captureTiming": "timing",
  "./screens/restoreMain": "restoreMain",
  "./screens/createSelection": "selection"
};

const loader = registerHooks({
  resolve(id, context, next) {
    if (id === "electron") {
      return {
        url: fake,
        shortCircuit: true
      };
    }

    if (context.parentURL?.endsWith("/screenshot/main/index.ts") || context.parentURL?.endsWith("/screenshot/main/captureWindows.ts")) {
      if ([
        "./screens",
        "./overlays",
        "./pin"
      ].includes(id)) {
        return {
          url: fake,
          shortCircuit: true
        };
      }

      if (Object.hasOwn(defaults, id)) {
        return {
          url: `data:text/javascript,${encodeURIComponent(`export {${defaults[id]} as default} from ${JSON.stringify(fake)};`)}`,
          shortCircuit: true
        };
      }
    }

    return next(id, context);
  }
});

const {
  registerCapture
} = await import("@/modules/screenshot/main");

const {
  app, state
} = await import(fake);

loader.deregister();

const png = await sharp({
  create: {
    width: 16,
    height: 16,
    channels: 4,
    background: "white"
  }
}).png().toBuffer();

/**
 * 建立带临时保存目录和模拟浮层的截图服务。
 * @param t 本轮测试上下文。
 * @param automatic 需要自动保存的来源列表。
 * @returns 截图服务、模拟回调与临时路径。
 */
async function setup(t, automatic = [
  "capture"
]) {
  const root = await fs.mkdtemp(join(tmpdir(), "desk-hub-capture-complete-"));

  t.after(() => {
    return fs.rm(root, {
      recursive: true,
      force: true
    });
  });
  app.removeAllListeners();

  app.getPath = () => {
    return root;
  };

  state.result = undefined;
  state.frames = [];
  state.prepared = [];
  state.restores = 0;
  state.selected = true;
  config.open(root);
  config.update({
    automatic
  });
  const onCaptured = t.mock.fn();

  const prepareForCapture = t.mock.fn((signal, keep) => {
    assert.equal(signal.aborted, false);

    return !keep;
  });

  const service = registerCapture({
    createOverlay: t.mock.fn(),
    createPin: t.mock.fn(),
    canExtract: () => {
      return false;
    },
    onExtractText: t.mock.fn(),
    onCaptured,
    prepareForCapture,
    getMainWindow: () => {
      return {
        isDestroyed: () => {
          return false;
        },
        isFocused: () => {
          return false;
        },
        webContents: {
          send: t.mock.fn()
        }
      };
    }
  });

  return {
    root,
    service,
    onCaptured,
    prepareForCapture,
    folder: join(root, "DeskHub")
  };
}

test("普通截图显示后即可预热下一次，滚动截图在结束后预热，停用后不再预热", async t => {
  const {
    service
  } = await setup(t, []);

  service.setEnabled(true);
  assert.equal(state.split, true);
  assert.deepEqual(state.prepared, [
    false
  ]);
  state.prepared = [];
  await service.start();
  assert.deepEqual(state.prepared, [
    true,
    false
  ]);
  state.prepared = [];
  await service.startScroll(async () => {
    assert.deepEqual(state.prepared, []);
  });
  assert.deepEqual(state.prepared, [
    false
  ]);
  state.prepared = [];
  service.setEnabled(false);
  await service.start();
  assert.deepEqual(state.prepared, []);
});

test("快捷、托盘和滚动截图按每轮配置处理桌宠，取消或失败后都释放本轮信号", async t => {
  const {
    service, prepareForCapture
  } = await setup(t, []);

  await service.start();
  const [
    first
  ] = state.frames;

  assert.deepEqual(prepareForCapture.mock.calls[0].arguments, [
    first.signal,
    false
  ]);
  assert.equal(first.overlayHidden, true);
  assert.ok(first.signal.aborted);
  config.update({
    keepDesktopPets: true,
    hideMainWindow: true
  });
  await service.start(true);
  const tray = state.frames.at(-1);

  assert.deepEqual(prepareForCapture.mock.calls[1].arguments, [
    tray.signal,
    true
  ]);
  assert.ok(tray.tray && tray.hideMainWindow && !tray.overlayHidden && tray.signal.aborted);
  await assert.rejects(service.startScroll(async (_image, _region, signal) => {
    assert.equal(signal, state.frames[2].signal);
    assert.equal(signal.aborted, false);
    assert.equal(state.frames[2].overlayHidden, false);
    config.update({
      keepDesktopPets: false
    });

    throw new Error("滚动失败");
  }), /滚动失败/u);
  assert.ok(state.frames[2].signal.aborted);
  await service.startScroll(async (_image, _region, signal) => {
    assert.equal(signal, state.frames[3].signal);
    assert.equal(signal.aborted, false);
    assert.equal(state.frames[3].overlayHidden, true);

    return png;
  });
  assert.ok(state.frames[3].signal.aborted);
  assert.equal(prepareForCapture.mock.callCount(), 4);
});

test("普通截图默认识别窗口，滚动截图和手动关闭识别后跳过枚举", async t => {
  const {
    service
  } = await setup(t, []);

  await service.start();
  assert.equal(state.frames[0].detectWindows, true);
  await service.startScroll(async () => {
    return undefined;
  });
  assert.equal(state.frames[1].detectWindows, false);
  config.update({
    detectWindows: false
  });
  await service.start(true);
  assert.equal(state.frames[2].detectWindows, false);
});

test("桌宠隐藏失败不读取桌面，自动恢复后可再次截图", async t => {
  const {
    service, prepareForCapture
  } = await setup(t, []);

  prepareForCapture.mock.mockImplementationOnce(() => {
    throw new Error("桌宠隐藏失败");
  });
  await assert.rejects(service.start(), /桌宠隐藏失败/u);
  assert.ok(prepareForCapture.mock.calls[0].arguments[0].aborted);
  assert.equal(state.frames.length, 0);
  await service.start();
  assert.equal(state.frames.length, 1);
});

test("滚动截图返回编辑器前已写入自动保存文件，每次采集只通知一次成功", async t => {
  const {
    service, folder, onCaptured
  } = await setup(t);

  const result = await service.startScroll(async () => {
    return png;
  });

  const files = await fs.readdir(folder);

  assert.deepEqual(result, png);
  assert.equal(files.length, 1);
  assert.deepEqual(await fs.readFile(join(folder, files[0])), png);
  assert.equal(onCaptured.mock.callCount(), 1);
  assert.equal(state.restores, 1);
});

test("取消后迟到的滚动结果不保存、不计次，也不交付给编辑器", async t => {
  const {
    service, folder, onCaptured
  } = await setup(t);

  const entered = Promise.withResolvers();

  const pending = Promise.withResolvers();

  const capture = service.startScroll(async () => {
    entered.resolve();

    return pending.promise;
  });

  await entered.promise;
  app.emit("before-quit");
  pending.resolve(png);
  assert.equal(await capture, undefined);
  assert.equal(onCaptured.mock.callCount(), 0);
  await assert.rejects(fs.stat(folder), /ENOENT/u);
});

test("未选区、截取失败及规则关闭时均不自动保存，采集失败不计次", async t => {
  const {
    service, folder, onCaptured
  } = await setup(t, []);

  state.selected = false;
  assert.equal(await service.startScroll(async () => {
    return png;
  }), undefined);
  state.selected = true;
  await assert.rejects(service.startScroll(async () => {
    throw new Error("截取失败");
  }), /截取失败/);
  assert.equal(onCaptured.mock.callCount(), 0);
  assert.deepEqual(await service.startScroll(async () => {
    return png;
  }), png);
  assert.equal(onCaptured.mock.callCount(), 1);
  await assert.rejects(fs.stat(folder), /ENOENT/u);
});

test("普通截图完成后的主进程交付不会再次写入由输出流程保存的图像", async t => {
  const {
    service, folder, onCaptured
  } = await setup(t);

  state.result = png;
  await service.start();
  assert.equal(onCaptured.mock.callCount(), 1);
  await assert.rejects(fs.stat(folder), /ENOENT/u);
});
