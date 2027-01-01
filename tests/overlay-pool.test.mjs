/**
 * 通过模拟窗口验证截图浮层的预加载、按屏领取、诊断和销毁。
 */
import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import {
  registerHooks
} from "node:module";
import test from "node:test";
import {
  setImmediate as nextTurn
} from "node:timers/promises";

// 两个虚拟屏幕只提供布局，待命期间不提供任何系统取屏能力。
const fake =
  `data:text/javascript,${
    encodeURIComponent(`
  export const screen = {getAllDisplays:()=>[1,2].map(id=>({
    id,scaleFactor:2,rotation:0,bounds:{x:(id-1)*800,y:0,width:800,height:600}
  }))};
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    return id === "electron" ? {
      shortCircuit: true,
      url: fake
    } : next(id, context);
  }
});

const {
  default: overlayPool
} = await import("@/modules/screenshot/main/overlayPool");

loader.deregister();
const {
  screen
} = await import(fake);

const [
  left,
  right
] = screen.getAllDisplays();

/**
 * 创建独立的浮层池，测试结束时清理所有尚未领取的窗口。
 * @param t 当前测试上下文。
 * @param beforeCreate 可选的创建前回调，用于模拟窗口创建失败。
 * @returns 浮层池和创建成功的窗口记录。
 */
function setup(t, beforeCreate) {
  const windows = [];

  const pool = overlayPool(bounds => {
    beforeCreate?.(bounds);

    // eslint-disable-next-line unicorn/prefer-event-target -- 使用与 BrowserWindow 相同的监听及销毁机制。
    const win = new EventEmitter();

    // eslint-disable-next-line unicorn/prefer-event-target -- 通过进程退出事件模拟预加载失败。
    const contents = new EventEmitter();

    contents.id = windows.length + 1;
    win.webContents = contents;

    win.isDestroyed = () => {
      return Boolean(win.closed);
    };

    win.destroy = () => {
      win.closed = true;
      win.emit("closed");
    };

    windows.push(win);

    return win;
  });

  t.after(() => {
    return pool.clear();
  });

  return {
    pool,
    windows
  };
}

test("普通截图显示后每轮只预热一屏，重复请求不重建已准备的窗口", async t => {
  const {
    pool, windows
  } = setup(t);

  pool.prepare(true);
  pool.prepare(true);
  assert.equal(windows.length, 0);
  await nextTurn();
  assert.equal(windows.length, 1);
  pool.prepare(true);
  await nextTurn();
  assert.equal(windows.length, 2);
  assert.equal(pool.take(left), windows[0]);
  assert.equal(pool.take(right), windows[1]);
});

test("截图结束时已经逐屏预热的任务在下一轮补齐其余屏幕", async t => {
  t.mock.method(screen, "getAllDisplays", () => {
    return [
      left,
      right,
      {
        ...right,
        id: 3
      }
    ];
  });
  const {
    pool, windows
  } = setup(t);

  pool.prepare(true);
  await nextTurn();
  assert.equal(windows.length, 1);
  pool.prepare();
  pool.prepare(true);
  await nextTurn();
  assert.equal(windows.length, 3);
  await nextTurn();
  assert.equal(windows.length, 3);
});

test("下一轮截图领取或清空待命窗口时立即取消尚未执行的逐屏任务", async t => {
  const {
    pool, windows
  } = setup(t);

  pool.prepare(true);
  await nextTurn();
  assert.equal(pool.take(left), windows[0]);
  await nextTurn();
  assert.equal(windows.length, 1);
  pool.prepare(true);
  await nextTurn();
  assert.equal(windows.length, 2);
  pool.clear();
  await nextTurn();
  assert.equal(windows.length, 2);
  assert.ok(windows[1].isDestroyed());
  assert.ok(!windows[0].isDestroyed());
});

test("单屏预热失败不重试或阻塞下一屏，之后仍可按需创建", async t => {
  const warning = t.mock.method(console, "warn", t.mock.fn());

  const create = t.mock.fn();

  create.mock.mockImplementationOnce(() => {
    throw new Error("模拟浮层创建失败");
  });
  const {
    pool, windows
  } = setup(t, create);

  pool.prepare(true);
  await nextTurn();
  assert.equal(windows.length, 0);
  assert.equal(warning.mock.callCount(), 1);
  await nextTurn();
  await nextTurn();
  assert.equal(create.mock.callCount(), 2);
  assert.equal(pool.take(right), windows[0]);
  assert.equal(pool.take(left), windows[1]);
});

test("按本轮屏幕序号区分待命、加载中和按需创建，不复用已领取或失效的窗口", async t => {
  const {
    pool, windows
  } = setup(t);

  const mark = t.mock.fn();

  mark.screen = t.mock.fn();
  pool.prepare();
  await nextTurn();
  const pending = pool.waitForActivation(windows[1].webContents.id);

  assert.equal(mark.screen.mock.callCount(), 0);
  assert.equal(pool.take(right, mark, 1), windows[1]);
  await pending;
  assert.equal(pool.take(left, mark, 2), windows[0]);
  assert.equal(pool.take(left, mark, 1), windows[2]);
  pool.prepare();
  await nextTurn();
  assert.equal(pool.take({
    ...right,
    scaleFactor: 1.25
  }, mark, 2), windows[5]);
  assert.ok(windows[4].isDestroyed());
  assert.deepEqual(mark.screen.mock.calls.map(call => {
    return call.arguments;
  }), [
    [
      1,
      "warm"
    ],
    [
      2,
      "loading"
    ],
    [
      1,
      "cold"
    ],
    [
      2,
      "cold"
    ]
  ]);
  assert.equal(mark.mock.callCount(), 0);
});

test("每屏仅预热一次，取用后才唤醒对应请求，下次截图创建新窗口", async t => {
  const {
    pool, windows
  } = setup(t);

  pool.prepare();
  pool.prepare();
  await nextTurn();
  assert.equal(windows.length, 2);
  let active = false;

  const wake = pool.waitForActivation(1).then(() => {
    active = true;
  });

  await nextTurn();
  assert.equal(active, false);
  const current = pool.take(left);

  assert.equal(current, windows[0]);
  await wake;
  assert.equal(active, true);
  assert.equal(pool.waitForActivation(1), undefined);
  assert.equal(current.webContents.listenerCount("did-fail-load"), 0);
  pool.prepare();
  await nextTurn();
  assert.equal(windows.length, 3);
  assert.equal(pool.take(left), windows[2]);
  pool.clear();
  assert.equal(windows[1].closed, true);
  assert.ok(!current.isDestroyed());
});

test("预加载失败或显示器缩放改变时销毁失效窗口，截图时按需创建", async t => {
  const {
    pool, windows
  } = setup(t);

  pool.prepare();
  await nextTurn();
  const canceled = pool.waitForActivation(1);

  windows[0].webContents.emit("did-fail-load");
  await canceled;
  assert.ok(windows[0].isDestroyed());
  assert.equal(pool.take(left), windows[2]);
  assert.equal(pool.take({
    ...right,
    scaleFactor: 1.25
  }), windows[3]);
  assert.ok(windows[1].isDestroyed());
});

test("退出时取消计划，释放所有待命窗口并结束等待中的取图请求", async t => {
  const {
    pool, windows
  } = setup(t);

  pool.prepare();
  pool.clear();
  await nextTurn();
  assert.equal(windows.length, 0);
  pool.prepare();
  await nextTurn();
  const requests = windows.map(w => {
    return pool.waitForActivation(w.webContents.id);
  });

  pool.clear();
  await Promise.all(requests);
  assert.ok(windows.every(w => {
    return w.isDestroyed();
  }));
});
