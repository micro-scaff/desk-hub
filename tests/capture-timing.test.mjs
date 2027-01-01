/**
 * 验证截图诊断的开关、分屏时间、终止原因以及晚到的焦点和选窗事件。
 */
import assert from "node:assert/strict";
import test from "node:test";

import captureTiming from "@/modules/screenshot/main/screens/captureTiming";

/**
 * 用可控的单调时钟采集本地诊断输出，测试结束后自动恢复环境。
 * @param t 当前测试上下文。
 * @returns 可调整的毫秒时间和已输出的各阶段记录。
 */
function diagnostics(t) {
  const state = {
    now: 1500,
    logs: []
  };

  t.mock.property(process, "env", {
    ...process.env,
    DESKHUB_CAPTURE_TIMING: "1"
  });
  t.mock.method(performance, "now", () => {
    return state.now;
  });
  t.mock.method(console, "info", (...args) => {
    assert.equal(args.length, 2);
    assert.equal(args[0], "[DeskHub capture ms]");
    state.logs.push(JSON.parse(args[1]));
  });

  return state;
}

test("截图计时默认关闭，非 1 开关也不创建计时器或取时", t => {
  t.mock.property(process, "env", {});
  const now = t.mock.method(performance, "now", t.mock.fn());

  assert.equal(captureTiming(), undefined);
  process.env.DESKHUB_CAPTURE_TIMING = "0";
  assert.equal(captureTiming(0), undefined);
  assert.equal(now.mock.callCount(), 0);
});

test("只输出从快捷键回调起算的累计毫秒和相对屏幕序号，焦点和选窗可晚于显示", t => {
  const state = diagnostics(t);

  const mark = captureTiming(1498);

  mark("start");
  mark.screen(1, "warm");
  mark.screen(2, "loading");
  state.now = 1504.46;
  mark("captured");
  mark.screen(2, "sent");
  state.now = 1508;
  mark.screen(2, "decoded");
  mark.screen(2, "ready");
  mark("painted");
  assert.deepEqual(state.logs, []);
  state.now = 1510;
  mark("shown");
  const shown = {
    start: 2,
    "screen1.warm": 2,
    "screen2.loading": 2,
    captured: 6.5,
    "screen2.sent": 6.5,
    "screen2.decoded": 10,
    "screen2.ready": 10,
    painted: 10,
    shown: 12
  };

  state.now = 1512;
  mark("focused");
  state.now = 1520;
  mark("windows");
  assert.deepEqual(state.logs, [
    shown,
    {
      ...shown,
      focused: 14
    },
    {
      ...shown,
      focused: 14,
      windows: 22
    }
  ]);
});

test("未显示的忙碌、失败和取消各自结束计时，新会话不继承旧计时", t => {
  const state = diagnostics(t);

  for (const stage of [
    "busy",
    "failed",
    "cancelled"
  ]) {
    const mark = captureTiming();

    state.now += 3;
    mark(stage);
  }

  assert.deepEqual(state.logs, [
    {
      busy: 3
    },
    {
      failed: 3
    },
    {
      cancelled: 3
    }
  ]);
});
