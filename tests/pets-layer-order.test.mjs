/** 验证独立模型的动态遮挡次序、共享索引和普通图集的固定顺序。 */
import assert from "node:assert/strict";
import test from "node:test";

import assemble from "@/modules/pets/model/rig/assemble";
import createCharacter from "@/modules/pets/model/rig/createCharacter";
import raster from "@/modules/pets/renderer/canvas2d/mesh/raster";

import petAtlas from "./helpers/petAtlas.mjs";

const ids = [
  "base",
  "arm",
  "head"
];

/**
 * 把三个颜色不同、网格密度不等的正方形重叠，便于直接验证最前层颜色。
 * @returns 与正式独立模型使用相同装配器的最小测试网格。
 */
function sample() {
  const atlas = {
    kind: "cat",
    size: 2048,
    stage: 1,
    layers: ids.map(id => {
      return {
        id,
        box: [
          0,
          0,
          1,
          1
        ],
        frame: [
          0,
          0,
          2048,
          2048
        ]
      };
    })
  };

  return assemble("cat", atlas, 1, {

    /**
     * 用动作中的同名参数直接控制各层的深度。
     * @param motion 要覆盖的深度值。
     * @returns 三层的投影、网格密度和遮挡位置。
     */
    parts(motion) {
      return Object.fromEntries(ids.map((id, index) => {
        return [
          id,
          {
            depth: motion[id],
            columns: index + 1,
            rows: index === 1 ? 2 : 1,

            /**
             * 用相同的画幅覆盖整个绘制区域。
             * @param u 水平位置。
             * @param v 垂直位置。
             * @returns 画幅内的顶点。
             */
            point(u, v) {
              return [
                u * 256,
                v * 256
              ];
            }
          }
        ];
      }));
    },

    /**
     * 将白色纹素按清单顺序分别染成红、绿、蓝。
     * @returns 预乘色参数与不改变姿态的空配置。
     */
    palette() {
      const colors = new Float32Array(12);

      for (let i = 0; i < ids.length; i++) {
        colors[i * 5] = 1;
        colors[i * 4 + 3] = 1;
      }

      return {
        colors,
        parameters: {}
      };
    }
  });
}

test("正负深度移动完整的三角形区间，同深度恢复图集顺序，顶点和染色始终不动", () => {
  const rig = sample();

  const {
    vertices, indices, ranges
  } = rig;

  const layout = structuredClone(ranges);

  const original = new Uint16Array(indices);

  const base = original.subarray(0, 6);

  const arm = original.subarray(6, 30);

  const head = original.subarray(30);

  const draw = raster(rig, {
    width: 1,
    height: 1,
    data: new Uint8Array(4).fill(255)
  });

  const surface = new Uint8ClampedArray(4 * 4 * 4);

  /**
   * 已经绑定的二维绘制器必须在下一帧看到新的前景色。
   * @param channel 0、1、2 分别表示红、绿、蓝色。
   * @returns {void} 无返回值。
   */
  function foreground(channel) {
    draw(surface, 4);
    assert.equal(surface[20 + channel], 255);
    assert.equal(surface[23], 255);
  }

  assert.equal(rig.update({}, undefined, false), false);
  const pose = new Float32Array(vertices);

  foreground(2);
  const moved = {
    base: 2,
    head: -1
  };

  assert.equal(rig.update(moved, undefined, false), true);
  assert.deepEqual(indices, new Uint16Array([
    ...head,
    ...arm,
    ...base
  ]));
  foreground(0);
  assert.equal(rig.update(moved, undefined, false), false);
  assert.equal(rig.update({
    base: 3,
    head: -.2
  }, undefined, false), false);
  assert.equal(rig.update({
    arm: 2,
    base: 2
  }, undefined, false), true);
  assert.deepEqual(indices, new Uint16Array([
    ...head,
    ...base,
    ...arm
  ]));
  foreground(1);
  assert.equal(rig.update({}, undefined, false), true);
  foreground(2);
  assert.equal(rig.update({
    head: NaN,
    base: Infinity
  }, undefined, false), false);
  assert.equal(rig.indices, indices);
  assert.deepEqual(indices, original);
  assert.equal(rig.vertices, vertices);
  assert.deepEqual(vertices, pose);
  assert.equal(rig.ranges, ranges);
  assert.deepEqual(ranges, layout);
});

test("坐下时尾巴移到前景，起身还原，重复帧无需通知显卡更新索引", () => {
  const actor = createCharacter("cat", 1, petAtlas("cat").atlas);

  const {
    indices
  } = actor;

  const original = new Uint16Array(indices);

  for (const catAction of [
    "idle",
    "sit",
    "rise"
  ]) {
    let changes = 0;

    for (let i = 0; i < 50; i++) {
      const changed = actor.advance({
        kind: "cat",
        stage: 1,
        pose: "idle",
        scene: "garden",
        catAction
      }, .08);

      changes += Number(changed);
    }

    assert.equal(actor.indices, indices);
    assert.equal(changes, catAction === "idle" ? 0 : 1);

    if (catAction === "sit") {
      assert.notDeepEqual(indices, original);
    } else {
      assert.deepEqual(indices, original);
    }
  }
});

test("模板宠物切换动作和朝向不改写索引", () => {
  const actor = createCharacter("dog", 1, petAtlas("dog").atlas);

  const original = new Uint16Array(actor.indices);

  for (const pose of [
    "idle",
    "run",
    "rest"
  ]) {
    assert.equal(actor.advance({
      kind: "dog",
      scene: "desktop",
      pose,
      stage: 1,
      facing: pose === "run" ? "left" : "right"
    }, .08), false);
    assert.deepEqual(actor.indices, original);
  }
});
