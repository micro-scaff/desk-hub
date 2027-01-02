/** 验证宠物模块在没有宿主样式和公共控件时仍有主题默认值与下拉定位能力。 */
import assert from "node:assert/strict";
import {
  globSync,
  readFileSync
} from "node:fs";
import test from "node:test";

import positionPanel from "@/modules/pets/components/positionPanel";

test("宠物界面使用的主题变量都有本地定义，宿主提供的变量都有回退值", () => {
  const styles = globSync("src/modules/pets/**/*.module.css").map(path => {
    return readFileSync(path, "utf8");
  }).join("\n");

  const local = new Set();

  for (const match of styles.matchAll(/(--[\w-]+)\s*:/gu)) {
    local.add(match[1]);
  }

  for (const match of styles.matchAll(/var\((--[\w-]+)\s*([,)])/gu)) {
    if (!local.has(match[1])) {
      assert.equal(match[2], ",", `${match[1]} 缺少独立运行时的默认值`);
    }
  }
});

test("宠物下拉列表优先向下展开，靠近窗口边缘时回收位置和可用高度", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");

  const viewport = {
    innerWidth: 400,
    innerHeight: 500
  };

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: viewport
  });

  const panel = {
    style: {},
    offsetWidth: 160,
    offsetHeight: 142,
    scrollHeight: 140
  };

  const rect = {
    left: 0,
    width: 120,
    top: 32,
    bottom: 68
  };

  const anchor = {

    /**
     * 模拟选择按钮在窗口移动后的边界。
     * @returns 当前用例指定的按钮矩形。
     */
    getBoundingClientRect: () => {
      return rect;
    }
  };

  try {
    positionPanel(anchor, panel);
    assert.equal(panel.style.left, "12px");
    assert.equal(panel.style.top, "74px");
    assert.equal(panel.style.minWidth, "120px");
    assert.equal(panel.style.maxHeight, "300px");
    rect.left = 280;
    rect.top = 410;
    rect.bottom = 446;
    positionPanel(anchor, panel);
    assert.equal(panel.style.left, "228px");
    assert.equal(panel.style.top, "262px");
    viewport.innerHeight = 200;
    rect.top = 120;
    rect.bottom = 156;
    positionPanel(anchor, panel);
    assert.equal(panel.style.maxHeight, "104px");
  } finally {
    if (original) {
      Object.defineProperty(globalThis, "window", original);
    } else {
      delete globalThis.window;
    }
  }
});
