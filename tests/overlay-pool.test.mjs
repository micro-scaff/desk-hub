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

function setup(t) {
  const windows = [];

  const pool = overlayPool(() => {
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
