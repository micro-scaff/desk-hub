/**
 * 验证桌面小游戏的边界、交互方向、可达路径与展示资源。
 */
import assert from "node:assert/strict";
import test from "node:test";

import resources from "@/i18/resources";
import copyRoute from "@/modules/pets/interaction/games/copyRoute";
import gameField from "@/modules/pets/interaction/games/gameField";
import gameIcons from "@/modules/pets/interaction/games/gameIcons";
import ropePull from "@/modules/pets/interaction/games/ropePull";
import toyPosition from "@/modules/pets/interaction/games/toyPosition";
import games from "@/modules/pets/interaction/memory/games";

test("每种可记录游戏都有独立图标与两种语言的名称", () => {
  assert.deepEqual(Object.keys(gameIcons), games);
  assert.equal(new Set(Object.values(gameIcons)).size, 7);

  for (const id of games) {
    const key = `gameHub_${id}`;

    assert.ok(resources.zh.pets[key]);
    assert.ok(resources.en.pets[key]);
  }
});

test("宠物停在四角时菜单、投球和操作栏均可用，位置以宠物中心为原点", () => {
  for (const [
    width,
    height
  ] of [
      [
        320,
        320
      ],
      [
        1366,
        768
      ]
    ]) {
    for (const [
      left,
      top
    ] of [
        [
          0,
          0
        ],
        [
          width - 72,
          0
        ],
        [
          0,
          height - 72
        ],
        [
          width - 72,
          height - 72
        ]
      ]) {
      const field = gameField({
        top,
        left,
        bottom: top + 72,
        width: 72,
        height: 72
      }, width, height);

      assert.equal(field.left + field.origin.x, left + 36);
      assert.equal(field.top + field.origin.y, top + 36);
      assert.equal(field.direction, left === 0 ? 1 : -1);
      assert.ok(field.panel.top >= 8 && field.panel.top + 94 <= height);
      assert.ok(field.menu.top >= 8 && field.menu.top + 242 <= height);
      assert.ok(field.panel.left >= 8 && field.panel.left + 292 <= width);
      assert.ok(field.menu.left >= 8 && field.menu.left + 292 <= width);

      for (const offset of [
        undefined,
        {
          x: -9999,
          y: -9999
        },
        {
          x: 9999,
          y: 9999
        }
      ]) {
        const point = toyPosition(field, offset, true);

        assert.ok(point.x >= 24 && point.x <= field.width - 24);
        assert.ok(point.y >= 24 && point.y <= 96);

        if (!offset) {
          assert.ok((point.x - field.origin.x) * field.direction > 0);
        }
      }
    }
  }
});

test("反向拉绳会松弛，向外拖动与逐次点按都能达成目标且不溢出", () => {
  for (const direction of [
    -1,
    1
  ]) {
    assert.equal(ropePull(0, direction, -direction * 1000), 0);
    assert.equal(ropePull(50, direction, -direction * 10), 42);
    assert.equal(ropePull(0, direction, direction * 1000), 50);
    assert.equal(ropePull(50, direction, direction * 1000), 100);

    let score = 0;

    for (let count = 0; count < 5; count++) {
      score = ropePull(score, direction);
    }

    assert.equal(score, 100);
  }
});

test("跟我做的全部路线都能逐个点击，节点间留有拖动余量", () => {
  const variants = new Set();

  for (let index = 0; index < 60; index++) {
    const route = copyRoute(232, index / 60);

    variants.add(JSON.stringify(route));
    assert.ok(route.length >= 4);

    for (const [
      position,
      point
    ] of route.entries()) {
      assert.ok(point.x >= 22 && point.x <= 210);
      assert.ok(point.y >= 22 && point.y <= 98);

      const remaining = route.slice(position + 1);

      for (const other of remaining) {
        assert.ok(Math.hypot(point.x - other.x, point.y - other.y) > 52);
      }
    }
  }

  assert.equal(variants.size, 6);
});
