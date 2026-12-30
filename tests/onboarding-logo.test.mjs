import assert from "node:assert/strict";
import test from "node:test";

import createBrandActions from "@/app/renderer/components/Brand/createBrandActions";

function setup(t, page, development) {
  t.mock.timers.enable({
    apis: [
      "setTimeout"
    ]
  });
  const actions = createBrandActions("calendar", page, development);

  const navigate = t.mock.fn();

  const replay = t.mock.fn();

  function doubleClick() {
    actions.click(1, navigate);
    t.mock.timers.tick(250);
    actions.click(2, navigate);
    actions.doubleClick(replay);
    t.mock.timers.tick(1000);
  }

  return {
    actions,
    navigate,
    replay,
    doubleClick
  };
}

test("Logo 鼠标单击等待双击判定后返回首页，键盘激活立即返回", t => {
  const {
    actions, navigate
  } = setup(t, "settings", false);

  actions.click(1, navigate);
  t.mock.timers.tick(200);
  assert.equal(navigate.mock.callCount(), 0);
  t.mock.timers.tick(500);
  assert.equal(navigate.mock.calls[0].arguments[0], "calendar");
  actions.click(0, navigate);
  assert.equal(navigate.mock.callCount(), 2);
});

test("开发环境首页双击 Logo 可反复重播，且不执行单击导航", t => {
  const {
    doubleClick, navigate, replay
  } = setup(t, "calendar", true);

  doubleClick();
  doubleClick();
  assert.equal(navigate.mock.callCount(), 0);
  assert.equal(replay.mock.callCount(), 2);
});

for (const development of [
  true,
  false
]) {
  const pages = [
    "notes",
    "settings"
  ];

  if (!development) {
    pages.push("calendar");
  }

  for (const page of pages) {
    test(`${development ? "开发" : "正式"}环境在 ${page} 页双击 Logo 无动作`, t => {
      const {
        doubleClick, navigate, replay
      } = setup(t, page, development);

      doubleClick();
      assert.equal(navigate.mock.callCount(), 0);
      assert.equal(replay.mock.callCount(), 0);
    });
  }
}

test("切换当前页、失焦或卸载时可取消待处理单击", t => {
  const {
    actions, navigate
  } = setup(t, "notes", true);

  actions.click(1, navigate);
  actions.cancel();
  t.mock.timers.tick(1000);
  assert.equal(navigate.mock.callCount(), 0);
});

test("全部工具停用时没有可导航或重播的首页", t => {
  const actions = createBrandActions(undefined, "settings", true);

  const callback = t.mock.fn();

  actions.click(0, callback);
  actions.doubleClick(callback);
  assert.equal(callback.mock.callCount(), 0);
});
