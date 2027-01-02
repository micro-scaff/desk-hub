/**
 * 通过真实录屏 IPC 和媒体授权回调验证窗口合并、权限与刷新时序，隔离系统桌面。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";
import {
  setImmediate
} from "node:timers/promises";

const electron = `data:text/javascript,${encodeURIComponent(`
  export const screen = {};
  export const desktopCapturer = {};
  export const systemPreferences = {};
  export const shell = {};
  export const nativeImage = {
    createEmpty: () => ({ isEmpty: () => true, toDataURL: () => "data:," })
  };
  export const native = {};
  export default () => native.read();
`)}`;

const hooks = registerHooks({
  resolve(id, context, next) {
    if (id === "electron" || id === "@/platform/screens/readShareableWindows") {
      return {
        shortCircuit: true,
        url: electron
      };
    }

    return id === "./appAudioPath" ? {
      shortCircuit: true,
      url: "data:text/javascript,export default () => \"\""
    } : next(id, context);
  }
});

const {
  default: registerSources
} = await import("@/modules/screen-recorder/main/registerSources");

const {
  desktopCapturer, native, shell, systemPreferences
} = await import(electron);

hooks.deregister();

/**
 * 构造带有可识别缩略图的 Electron 来源。
 * @param id Electron 媒体编号。
 * @param name 显示名称。
 * @returns 模拟的桌面采集来源。
 */
function source(id, name = "文稿") {
  return {
    id,
    name,
    display_id: "2",
    thumbnail: {
      isEmpty: () => {
        return false;
      },
      toDataURL: () => {
        return `preview-${id}`;
      }
    }
  };
}

/**
 * 以当前主框架身份调用录屏入口，按测试设置返回原生与 Electron 两套窗口列表。
 * @param t Node 测试上下文。
 * @param platform 受测平台，默认 macOS。
 * @returns 权限与来源设置、录屏 IPC 方法和媒体请求入口。
 */
function setup(t, platform = "darwin") {
  t.mock.property(process, "platform", platform);
  const state = {
    permission: "granted",
    sources: [],
    windows: []
  };

  systemPreferences.getMediaAccessStatus = t.mock.fn(type => {
    assert.equal(type, "screen");

    return state.permission;
  });
  shell.openExternal = t.mock.fn();
  desktopCapturer.getSources = t.mock.fn(async () => {
    return state.sources;
  });
  native.read = t.mock.fn(async () => {
    return state.windows;
  });
  const handlers = new Map();

  let request;

  const web = {
    mainFrame: {},
    ipc: {
      handle: handlers.set.bind(handlers)
    },
    session: {
      setDisplayMediaRequestHandler(handler) {
        request = handler;
      }
    }
  };

  registerSources({
    webContents: web,
    getMediaSourceId() {
      return "window:7:12";
    }
  });
  const event = {
    sender: web,
    senderFrame: web.mainFrame
  };

  return {
    state,
    handlers,
    sources: handlers.get("recorder:sources").bind(undefined, event),
    select: handlers.get("recorder:select").bind(undefined, event),
    access: handlers.get("recorder:screenAccess").bind(undefined, event),

    /**
     * 请求指定框架的画面和系统声音。
     * @param frame 发起媒体请求的框架，默认主框架。
     * @returns 媒体授权内容，拒绝时为空对象。
     */
    media(frame = web.mainFrame) {
      return new Promise(resolve => {
        request({
          frame,
          audioRequested: true
        }, resolve);
      });
    }
  };
}

test("macOS 未授权时忽略残缺列表，只在主动请求时打开屏幕录制设置", async t => {
  const {
    state, sources, access, select, handlers
  } = setup(t);

  state.permission = "denied";
  state.sources = [
    source("window:8:0")
  ];
  assert.deepEqual(await sources(true), []);
  assert.equal(native.read.mock.callCount(), 0);
  assert.throws(() => {
    select("window:8:0");
  }, /失效/u);
  assert.equal(await access(false), false);
  assert.equal(await handlers.get("recorder:screenAccess")({}, true), false);
  assert.equal(shell.openExternal.mock.callCount(), 0);
  assert.equal(await access(true), false);
  assert.deepEqual(shell.openExternal.mock.calls[0].arguments, [
    "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture"
  ]);
  state.permission = "granted";
  assert.equal(await access(true), true);
  assert.equal(shell.openExternal.mock.callCount(), 1);
});

test("macOS 按窗口编号排除主窗并合并缩略图，保留同名窗口和无标题的应用窗口", async t => {
  const {
    state, sources, select, media, handlers
  } = setup(t);

  state.sources = [
    source("window:7:0", "主窗口"),
    source("window:8:3"),
    source("window:9:0")
  ];
  state.windows = [
    {
      id: 7,
      app: "DeskHub",
      title: "主窗口"
    },
    {
      id: 8,
      app: "编辑器",
      title: "文稿"
    },
    {
      id: 10,
      app: "编辑器",
      title: "文稿"
    },
    {
      id: 11,
      app: "计算器",
      title: ""
    }
  ];

  const list = await sources(true);

  const byId = new Map(list.map(item => {
    return [
      item.id,
      item
    ];
  }));

  assert.equal(list.length, 4);
  assert.equal(byId.get("window:8:3").image, "preview-window:8:3");
  assert.equal(byId.get("window:9:0").image, "preview-window:9:0");
  assert.match(byId.get("window:10:0").name, /文稿/u);
  assert.notEqual(byId.get("window:8:3").name, byId.get("window:10:0").name);
  assert.match(byId.get("window:11:0").name, /计算器/u);
  assert.equal(byId.get("window:11:0").image, "");
  assert.deepEqual(await handlers.get("recorder:sources")({}, true), []);
  assert.throws(() => {
    handlers.get("recorder:select")({}, "window:11:0");
  }, /无效/u);
  assert.deepEqual(await media(), {});
  select("window:11:0");
  assert.deepEqual(await media({}), {});
  const grant = await media();

  assert.equal(grant.video.id, "window:11:0");
  assert.equal(grant.audio, "loopback");
});

test("读取其他桌面窗口期间撤销授权，丢弃窗口与缩略图，屏幕来源不经过窗口合并", async t => {
  const {
    state, sources, select, media
  } = setup(t);

  state.sources = [
    source("screen:7:0", "显示器")
  ];
  const screens = await sources(false);

  assert.equal(screens[0].id, "screen:7:0");
  assert.equal(native.read.mock.callCount(), 0);
  state.sources = [
    source("window:8:0")
  ];
  await sources(true);
  select("window:8:0");
  const pending = Promise.withResolvers();

  state.windows = pending.promise;
  const result = sources(true);

  await setImmediate();
  state.permission = "denied";
  pending.resolve([]);
  assert.deepEqual(await result, []);
  assert.deepEqual(await media(), {});
});

test("macOS 已授权时 Electron 枚举失败仍能选择系统窗口，均无结果时保留错误", async t => {
  const {
    state, sources, select, media
  } = setup(t);

  desktopCapturer.getSources = async () => {
    throw new Error("窗口枚举失败");
  };

  state.windows = [
    {
      id: 15,
      app: "计算器",
      title: ""
    }
  ];
  const list = await sources(true);

  assert.equal(list[0].id, "window:15:0");
  select(list[0].id);
  const grant = await media();

  assert.equal(grant.video.id, list[0].id);
  state.windows = [];
  await assert.rejects(sources(true), /窗口枚举失败/u);
});

test("刷新移除失效来源，延迟返回的旧窗口列表不能覆盖当前选择", async t => {
  const {
    state, sources, select, media
  } = setup(t);

  state.sources = [
    source("window:8:0")
  ];
  await sources(true);
  select("window:8:0");
  const pending = Promise.withResolvers();

  state.windows = pending.promise;
  const old = sources(true);

  await setImmediate();
  state.windows = [];
  state.sources = [
    source("window:9:0")
  ];
  await sources(true);
  assert.deepEqual(await media(), {});
  assert.throws(() => {
    select("window:8:0");
  }, /失效/u);
  select("window:9:0");
  pending.resolve([]);
  assert.deepEqual(await old, []);
  const grant = await media();

  assert.equal(grant.video.id, "window:9:0");
  select("window:9:0");
});

test("Windows 保留 Electron 窗口来源，不请求 macOS 的权限或设置", async t => {
  const {
    state, sources, access
  } = setup(t, "win32");

  state.sources = [
    source("window:7:12", "主窗口"),
    source("window:8:0")
  ];
  const list = await sources(true);

  assert.equal(list.length, 1);
  assert.equal(list[0].id, "window:8:0");
  assert.equal(list[0].image, "preview-window:8:0");
  assert.equal(await access(true), true);
  assert.equal(systemPreferences.getMediaAccessStatus.mock.callCount(), 0);
  assert.equal(shell.openExternal.mock.callCount(), 0);
  assert.equal(native.read.mock.callCount(), 0);
});
