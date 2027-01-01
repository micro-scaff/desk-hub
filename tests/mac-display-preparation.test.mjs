/**
 * 使用模拟屏幕与可控的桌宠隐藏等待验证预枚举时序，测试不访问真实屏幕。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

const fake = `data:text/javascript,${encodeURIComponent(`
  export const binding = {};
  export const timing = {};
  export const screen = {
    getAllDisplays: () => [{ id: 21, size: { width: 2, height: 1 }, scaleFactor: 1 }],
    getDisplayMatching: () => ({ displayFrequency: 60 })
  };
  export const systemPreferences = {getMediaAccessStatus: () => "granted"};
  export const desktopCapturer = {};
  export default () => binding;
  export const setTimeout = () => timing.wait.promise;
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    const timer = id === "node:timers/promises" && context.parentURL?.endsWith("/takeScreens.ts");

    return timer || id === "electron" || id === "./loadMacCapture" ? {
      shortCircuit: true,
      url: fake
    } : next(id, context);
  }
});

const {
  default: takeScreens
} = await import("@/modules/screenshot/main/screens/takeScreens");

const {
  default: macScreens
} = await import("@/modules/screenshot/main/screens/macScreens");

loader.deregister();
const {
  binding, timing, systemPreferences
} = await import(fake);

/**
 * 创建单次可取消的截图会话，模拟异步返回的 BGRA 原图。
 * @param t 当前测试上下文。
 * @returns 本轮的窗口、取消控制器和预枚举句柄。
 */
function fixture(t) {
  t.mock.property(process, "platform", "darwin");
  const controller = new AbortController();

  const handle = {};

  timing.wait = Promise.withResolvers();
  binding.prepareDisplays = t.mock.fn(() => {
    return handle;
  });
  binding.invalidateDisplays = t.mock.fn();
  binding.capture = t.mock.fn(async () => {
    return [
      Buffer.alloc(62)
    ];
  });

  const main = {
    getBounds: () => {
      return {};
    },
    getMediaSourceId: () => {
      return "window:123:1";
    },
    isVisible: () => {
      return true;
    },
    isMinimized: () => {
      return false;
    }
  };

  return {
    controller,
    handle,
    options: {
      signal: controller.signal,
      main,
      overlayHidden: true,
      tray: false,
      scroll: false
    }
  };
}

test("隐藏桌宠时只预枚举一次，完成隐藏后才携带句柄读取原图", async t => {
  const {
    options, handle
  } = fixture(t);

  const pending = takeScreens(options);

  macScreens.prepareDisplays(binding, options.signal);
  assert.equal(binding.prepareDisplays.mock.callCount(), 1);
  assert.equal(binding.capture.mock.callCount(), 0);
  timing.wait.resolve();
  const frames = await pending;

  assert.equal(frames[0].mime, "image/bmp");
  assert.equal(binding.capture.mock.calls[0].arguments[2], handle);
  await macScreens(binding, options.signal, [], 21);
  assert.equal(binding.capture.mock.calls[1].arguments.length, 2);
});

test("排除主窗、托盘菜单和无需隐藏桌宠时，不提前读取显示器", async t => {
  const {
    options
  } = fixture(t);

  timing.wait.resolve();
  await takeScreens({
    ...options,
    hideMainWindow: true
  });
  await takeScreens({
    ...options,
    tray: true
  });
  await takeScreens({
    ...options,
    overlayHidden: false
  });
  assert.equal(binding.prepareDisplays.mock.callCount(), 0);
  assert.deepEqual(binding.capture.mock.calls[0].arguments[0], [
    123
  ]);
  assert.equal(binding.capture.mock.callCount(), 3);
});

test("取消隐藏等待后不读取像素，下一轮不能继承旧预枚举句柄", async t => {
  const {
    controller, options
  } = fixture(t);

  const pending = takeScreens(options);

  controller.abort();
  timing.wait.resolve();
  await assert.rejects(pending, {
    name: "AbortError"
  });
  assert.equal(binding.capture.mock.callCount(), 0);
  await macScreens(binding, new AbortController().signal, []);
  assert.equal(binding.capture.mock.calls[0].arguments.length, 2);
});

test("权限不足时不启动预枚举，预枚举失败或缓存命中仍可正常取屏", async t => {
  const {
    options
  } = fixture(t);

  const permission = t.mock.method(systemPreferences, "getMediaAccessStatus", () => {
    return "denied";
  });

  macScreens.prepareDisplays(binding, options.signal);
  assert.equal(binding.invalidateDisplays.mock.callCount(), 1);
  assert.equal(binding.prepareDisplays.mock.callCount(), 0);
  permission.mock.restore();
  timing.wait.resolve();
  binding.prepareDisplays.mock.mockImplementationOnce(() => {
    throw new Error("预枚举失败");
  });
  await takeScreens(options);
  binding.prepareDisplays.mock.mockImplementationOnce(() => {
    return undefined;
  });
  await takeScreens(options);
  assert.equal(binding.capture.mock.callCount(), 2);
  assert.equal(binding.capture.mock.calls[0].arguments.length, 2);
  assert.equal(binding.capture.mock.calls[1].arguments.length, 2);
});
