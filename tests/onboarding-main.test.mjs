/**
 * 验证七步首次引导、单步升级提示、重播与本机确认记录的生命周期。
 */
import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import fs from "node:fs";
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

import {
  defaultSettings
} from "@/settings/schema";

const testVersion = "1.4.0";

const welcomeSteps = [
  "welcome",
  "capture",
  "shortcuts",
  "recorder",
  "search",
  "workspace",
  "pets"
];

const fake = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const app = {};
  export const ipcRenderer = new EventEmitter();
`)}`;

const loader = registerHooks({
  resolve(name, context, next) {
    return name === "electron" ? {
      shortCircuit: true,
      url: fake
    } : next(name, context);
  }
});

const {
  app, ipcRenderer
} = await import(fake);

const {
  default: registerHomePresentation
} = await import("@/app/onboarding/main");

const {
  default: api
} = await import("@/app/onboarding/preload");

const {
  default: readSnapshot
} = await import("@/app/main/transfer/readSnapshot");

loader.deregister();

function setup(t) {
  const root = fs.mkdtempSync(join(tmpdir(), "deskhub-onboarding-"));

  t.after(() => {
    ipcRenderer.removeAllListeners();
    fs.rmSync(root, {
      recursive: true,
      force: true
    });
  });

  app.getPath = key => {
    assert.equal(key, "userData");

    return root;
  };

  return join(root, "onboarding.json");
}

/**
 * 在独立的消息总线上启动引导服务。
 * @param version 模拟安装的版本。
 * @param development 是否为开发模式。
 * @param packaged 是否模拟已打包的应用。
 * @param additional 可选的额外展示来源。
 * @returns 模拟窗口、事件、展示状态及消息接口。
 */
function launch(version = testVersion, development = false, packaged = !development, additional = []) {
  app.getVersion = () => {
    return version;
  };

  app.isPackaged = packaged;

  // 使用临时用户目录和真实的预加载与主进程接口，仅替换 Electron 消息总线。
  const handlers = new Map();

  const state = {
    visible: true,
    minimized: false
  };

  // eslint-disable-next-line unicorn/prefer-event-target -- 与 Electron 窗口保持相同的事件接口。
  const contents = new EventEmitter();

  contents.ipc = {
    handle: handlers.set.bind(handlers)
  };
  contents.send = ipcRenderer.emit.bind(ipcRenderer);
  contents.mainFrame = {};
  const event = {
    sender: contents,
    senderFrame: contents.mainFrame
  };

  ipcRenderer.invoke = async (name, ...args) => {
    return structuredClone(handlers.get(name)(event, ...args));
  };

  // eslint-disable-next-line unicorn/prefer-event-target -- 与 Electron 窗口保持相同的事件接口。
  const main = new EventEmitter();

  main.webContents = contents;

  main.isVisible = () => {
    return state.visible;
  };

  main.isMinimized = () => {
    return state.minimized;
  };

  main.isDestroyed = () => {
    return false;
  };

  return {
    main,
    event,
    state,
    contents,
    presenting: registerHomePresentation(main, development, additional)
  };
}

for (const outcome of [
  "completed",
  "skipped",
  "closed"
]) {
  test(`首次引导 ${outcome} 后同版重启、重显和返回首页均不再弹出`, async t => {
    const file = setup(t);

    const {
      presenting
    } = launch();

    const content = await api.get("startup");

    assert.equal(content.type, "welcome");
    assert.deepEqual(content.steps, welcomeSteps);
    assert.equal(presenting(), true);
    assert.equal(fs.existsSync(file), false);
    await api.complete(content.id, outcome);
    assert.equal(presenting(), false);
    assert.equal(await api.get("home"), null);
    assert.equal(await api.get("reopen"), null);
    launch();
    assert.equal(await api.get("startup"), null);
    assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")), {
      welcomeCompleted: true,
      lastConfirmedVersion: testVersion
    });
  });
}

test("按数字比较跨版升级，每次升级只展示一个更新步骤，降级保留最高版本", async t => {
  const file = setup(t);

  launch("1.0.9");
  const welcome = await api.get("startup");

  await api.complete(welcome.id, "completed");
  launch();
  const update = await api.get("startup");

  assert.equal(update.type, "update");
  assert.equal(update.version, testVersion);
  assert.deepEqual(update.steps, [
    "update"
  ]);
  launch();
  const retry = await api.get("startup");

  assert.equal(retry.type, "update");
  await api.complete(retry.id, "skipped");
  launch("1.10.0");
  const latest = await api.get("startup");

  assert.deepEqual(latest.steps, [
    "update"
  ]);
  await api.complete(latest.id, "closed");
  launch("1.9.9");
  assert.equal(await api.get("startup"), null);
  launch("1.10.0");
  assert.equal(await api.get("startup"), null);
  assert.equal(JSON.parse(fs.readFileSync(file, "utf8")).lastConfirmedVersion, "1.10.0");
  assert.equal("onboarding" in readSnapshot(defaultSettings(process.platform === "darwin")), false);
});

test("后台不展示，显示或恢复后重复查询不叠加，仅弹窗可见期间拦截截图", async t => {
  const file = setup(t);

  const {
    main, state, presenting
  } = launch();

  state.visible = false;
  const shown = t.mock.fn();

  const unsubscribe = api.onShow(shown);

  assert.equal(await api.get("startup"), null);
  assert.equal(presenting(), false);
  state.visible = true;
  main.emit("show");
  assert.equal(shown.mock.callCount(), 1);
  const [
    first,
    second
  ] = await Promise.all([
    api.get("reopen"),
    api.get("home")
  ]);

  assert.equal(first.id, second.id);
  assert.equal(presenting(), true);
  state.minimized = true;
  assert.equal(await api.get("home"), null);
  assert.equal(presenting(), false);
  state.minimized = false;
  main.emit("restore");
  assert.equal(shown.mock.callCount(), 2);
  const restored = await api.get("reopen");

  assert.equal(restored.id, first.id);
  assert.equal(presenting(), true);
  state.visible = false;
  assert.equal(presenting(), false);
  unsubscribe();
  main.emit("show");
  assert.equal(shown.mock.callCount(), 2);
  assert.equal(fs.existsSync(file), false);
  launch();
  const restarted = await api.get("startup");

  assert.equal(restarted.type, "welcome");
});

test("正式和预览构建拒绝重播，开发重播可反复执行且不改写正式记录", async t => {
  const file = setup(t);

  launch("1.0.0", false, false);
  assert.equal(await api.get("replay"), null);
  const welcome = await api.get("startup");

  await api.complete(welcome.id, "completed");
  const original = fs.readFileSync(file, "utf8");

  launch(testVersion, true, true);
  assert.equal(await api.get("replay"), null);
  launch(testVersion, true);
  const replay = await api.get("replay");

  assert.equal(replay.type, "welcome");
  assert.deepEqual(replay.steps, welcomeSteps);
  await api.complete(replay.id, "completed");
  const again = await api.get("replay");

  assert.notEqual(again.id, replay.id);
  assert.deepEqual(again.steps, welcomeSteps);
  await api.complete(again.id, "closed");
  assert.equal(fs.readFileSync(file, "utf8"), original);
  const update = await api.get("home");

  assert.equal(update.type, "update");
  assert.deepEqual(update.steps, [
    "update"
  ]);
});

test("非法来源、上下文、过期标识和重复确认无法更改记录，主文档重载后重新展示", async t => {
  const file = setup(t);

  const {
    event, contents, presenting
  } = launch();

  await assert.rejects(api.get("unknown"), TypeError);
  const first = await api.get("startup");

  event.sender = {};
  await assert.rejects(api.get("home"), /主窗口/);
  await assert.rejects(api.complete(first.id, "completed"), /主窗口/);
  event.sender = contents;
  event.senderFrame = {};
  await assert.rejects(api.get("home"), /主窗口/);
  await assert.rejects(api.complete(first.id, "completed"), /主窗口/);
  event.senderFrame = contents.mainFrame;
  await assert.rejects(api.complete(first.id, "unknown"), TypeError);
  contents.emit("did-start-navigation", {
    isMainFrame: true,
    isSameDocument: false
  });
  assert.equal(presenting(), false);
  const next = await api.get("startup");

  await assert.rejects(api.complete(first.id, "completed"), TypeError);
  assert.equal(fs.existsSync(file), false);
  await api.complete(next.id, "completed");
  assert.equal(presenting(), false);
  await assert.rejects(api.complete(next.id, "completed"), TypeError);
});

test("原子保存失败保留当前内容，解除写入故障后可用同一个标识重试", async t => {
  const file = setup(t);

  const {
    presenting
  } = launch();

  const content = await api.get("startup");

  fs.mkdirSync(file);
  await assert.rejects(api.complete(content.id, "skipped"));
  fs.rmdirSync(file);
  assert.equal(fs.existsSync(file), false);
  assert.equal(presenting(), true);
  const current = await api.get("home");

  assert.equal(current.id, content.id);
  await api.complete(content.id, "skipped");
  assert.equal(presenting(), false);
  assert.equal(await api.get("home"), null);
});

test("损坏的存档不会被静默覆盖，修复后重新查询可以正常展示", async t => {
  const file = setup(t);

  const {
    presenting
  } = launch();

  fs.writeFileSync(file, "{}");
  await assert.rejects(api.get("startup"), /记录无效/);
  assert.equal(presenting(), false);
  assert.equal(fs.readFileSync(file, "utf8"), "{}");
  fs.writeFileSync(file, JSON.stringify({
    welcomeCompleted: true,
    lastConfirmedVersion: "1.1.1"
  }));
  const update = await api.get("startup");

  assert.equal(update.type, "update");
});

test("其他来源可按每次回首页独立展示，不能覆盖未确认的引导或修改其记录", async t => {
  const file = setup(t);

  const complete = t.mock.fn();

  const provide = t.mock.fn(context => {
    if (context === "home") {
      return {
        content: {
          id: "example",
          type: "example"
        },
        blockCapture: false,
        complete
      };
    }
  });

  const {
    presenting
  } = launch(testVersion, false, true, [
    provide
  ]);

  const first = await api.get("home");

  assert.equal(first.type, "welcome");
  const repeated = await api.get("home");

  assert.equal(repeated.id, first.id);
  assert.equal(provide.mock.callCount(), 0);
  await api.complete(first.id, "completed");
  const progress = fs.readFileSync(file, "utf8");

  assert.equal(await api.get("reopen"), null);
  const example = await api.get("home");

  assert.equal(example.type, "example");
  assert.equal(presenting(), false);
  await api.complete("example", "closed");
  const again = await api.get("home");

  assert.equal(again.type, "example");
  assert.equal(complete.mock.calls[0].arguments[0], "closed");
  assert.equal(fs.readFileSync(file, "utf8"), progress);
});
