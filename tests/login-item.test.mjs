import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

const flag = "--desk-hub-login";

const fake = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const app = new EventEmitter();
  export const main = new EventEmitter();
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
  default: registerLoginItem
} = await import("@/app/main/loginItem");

loader.deregister();

const {
  app, main
} = await import(fake);

function start(t, platform, {
  login = false, enabled = login, packaged = true
} = {}) {
  const argv = [
    process.execPath
  ];

  if (platform === "win32" && login) {
    argv.push(flag);
  }

  t.mock.property(process, "platform", platform);
  t.mock.property(process, "argv", argv);

  t.after(() => {
    app.removeAllListeners();
    main.removeAllListeners();
  });

  const state = {
    openAtLogin: enabled,
    wasOpenedAtLogin: platform === "darwin" && login,
    executableWillLaunchAtLogin: enabled
  };

  app.isPackaged = packaged;
  app.dock = platform === "darwin" ? {
    hide: t.mock.fn(),
    show: t.mock.fn()
  } : undefined;
  app.getLoginItemSettings = t.mock.fn(() => {
    return state;
  });
  app.setLoginItemSettings = t.mock.fn(({
    openAtLogin
  }) => {
    state.openAtLogin = openAtLogin;
    state.executableWillLaunchAtLogin = openAtLogin;
  });
  const show = t.mock.fn();

  let handler;

  main.webContents = {
    ipc: {
      handle(name, callback) {
        assert.equal(name, "settings:login-item");
        handler = callback;
      }
    }
  };
  const interacting = t.mock.fn();

  registerLoginItem(main, show, interacting);

  return {
    state,
    interacting,
    show,
    item(value) {
      return handler({}, value);
    }
  };
}

test("手动启动显示主窗，Windows 登录项读写参数一致，反映系统禁用状态", t => {
  const {
    show, item, state
  } = start(t, "win32");

  main.emit("ready-to-show");
  assert.equal(show.mock.callCount(), 1);
  assert.equal(item(), "disabled");
  assert.equal(app.setLoginItemSettings.mock.callCount(), 0);
  assert.equal(item(true), "enabled");
  const [
    write
  ] = app.setLoginItemSettings.mock.calls[0].arguments;

  const [
    read
  ] = app.getLoginItemSettings.mock.calls.at(-1).arguments;

  assert.deepEqual(write.args, [
    flag
  ]);
  assert.deepEqual(read.args, write.args);
  assert.equal(read.path, process.execPath);
  assert.equal(read.path, write.path);
  state.executableWillLaunchAtLogin = false;
  assert.equal(item(), "blocked");
  assert.equal(item(false), "disabled");
});

for (const platform of [
  "win32",
  "darwin"
]) {
  test(`${platform} 登录启动保持主窗隐藏，就绪后手动打开可唤起`, t => {
    const {
      show
    } = start(t, platform, {
      login: true
    });

    app.emit("activate");
    main.emit("ready-to-show");
    assert.equal(show.mock.callCount(), 0);

    if (platform === "win32") {
      app.emit("second-instance", {}, process.argv);
      assert.equal(show.mock.callCount(), 0);
      app.emit("second-instance", {}, [
        process.execPath
      ]);
    } else {
      assert.equal(app.dock.hide.mock.callCount(), 1);
      assert.equal(app.dock.show.mock.callCount(), 0);
      app.emit("activate");
      main.emit("show");
      assert.equal(app.dock.show.mock.callCount(), 1);
    }

    assert.equal(show.mock.callCount(), 1);
  });
}

test("macOS 已开启登录项时，手动启动仍显示主窗口和程序坞图标", t => {
  const {
    show, item
  } = start(t, "darwin", {
    enabled: true
  });

  main.emit("ready-to-show");
  assert.equal(item(), "enabled");
  assert.equal(show.mock.callCount(), 1);
  assert.equal(app.dock.hide.mock.callCount(), 0);
  assert.equal(app.setLoginItemSettings.mock.callCount(), 0);
});

test("macOS 开启后按系统回读提示待批准，批准后重新读取生效", t => {
  const {
    item, state
  } = start(t, "darwin");

  app.setLoginItemSettings.mock.mockImplementationOnce(() => {
    state.status = "requires-approval";
  });
  assert.equal(item(true), "approval");
  assert.equal(app.setLoginItemSettings.mock.calls[0].arguments[0].openAtLogin, true);
  state.status = "enabled";
  state.openAtLogin = true;
  assert.equal(item(), "enabled");
});

test("登录项拒绝非法输入并报告系统读取和写入失败", t => {
  const {
    item
  } = start(t, "win32");

  assert.throws(() => {
    item("false");
  }, TypeError);
  assert.equal(app.setLoginItemSettings.mock.callCount(), 0);

  function fail() {
    throw new Error("系统访问失败");
  }

  app.setLoginItemSettings.mock.mockImplementationOnce(fail);
  assert.throws(() => {
    item(true);
  }, /系统访问失败/u);
  app.getLoginItemSettings.mock.mockImplementationOnce(fail);
  assert.throws(item, /系统访问失败/u);
});

const unavailable = Object.entries({
  darwin: "development",
  linux: "unsupported"
});

for (const [
  platform,
  status
] of unavailable) {
  test(`${status} 环境不注册登录项`, t => {
    const {
      item
    } = start(t, platform, {
      packaged: status !== "development"
    });

    assert.equal(item(), status);
    assert.equal(item(true), status);
    assert.equal(app.setLoginItemSettings.mock.callCount(), 0);
  });
}

test("宠物交互触发系统激活时主窗保持隐藏，离开浮层后仍可主动打开", t => {
  const {
    interacting, show
  } = start(t, "darwin", {
    login: true
  });

  main.emit("ready-to-show");
  interacting.mock.mockImplementationOnce(() => {
    return true;
  });
  app.emit("activate");
  assert.equal(show.mock.callCount(), 0);
  app.emit("activate");
  assert.equal(show.mock.callCount(), 1);
});
