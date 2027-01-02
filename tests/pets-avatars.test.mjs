/**
 * 检查卡通角色的参数、图案复现和姿态过渡。
 */
import assert from "node:assert/strict";
import test from "node:test";

import preset from "@/modules/pets/species/preset";
import valid from "@/modules/pets/renderer/avatar/config/valid";
import markings from "@/modules/pets/renderer/canvas2d/generation/markings";
import poseFrame from "@/modules/pets/renderer/avatar/poseFrame";

test("卡通猫狗的四类预设均能复现，切换种子仅修改局部花纹", () => {
  for (const kind of [
    "cat",
    "dog"
  ]) {
    for (const i of [
      0,
      1,
      2,
      3
    ]) {
      const coat = Object.freeze(preset(kind, i));

      assert.ok(valid(coat));
      const restored = structuredClone(coat);

      assert.deepEqual(markings(coat), markings(restored));
      assert.deepEqual(markings(coat), markings({
        ...coat,
        base: "#000000"
      }));
      assert.notDeepEqual(markings(coat), markings({
        ...coat,
        seed: 38
      }));
      assert.deepEqual(markings({
        ...coat,
        pattern: "plain"
      }), {
        head: "",
        torso: "",
        tail: ""
      });
    }
  }
});

test("拒绝错误版本、越界参数和无效色值，局部毛色开关允许空值", () => {
  const cat = preset("cat");

  assert.ok(valid({
    ...cat,
    paws: "",
    seed: 999_999,
    intensity: 100
  }));
  assert.ok(!valid(null));

  for (const patch of [
    {
      seed: 1.2
    },
    {
      seed: 1_000_000
    },
    {
      intensity: -1
    },
    {
      intensity: 101
    },
    {
      pattern: "unknown"
    },
    {
      generator: 2
    },
    {
      base: "red"
    },
    {
      eyes: undefined
    }
  ]) {
    assert.ok(!valid({
      ...cat,
      ...patch
    }));
  }
});

test("从移动过渡到伸展，角度插值不会改变物种和外观，静态动作立即生效", () => {
  const run = poseFrame("run", 0.15);

  const stretch = poseFrame("stretch", 0.18, run, 0.03);

  assert.ok(stretch.stride > 0 && stretch.run < 1);
  assert.ok(stretch.stretch > 0 && stretch.stretch < 1);
  assert.equal(poseFrame("rest", 0).open, 0);
  assert.equal(poseFrame("stretch", 0).stretch, 1);
  assert.equal(poseFrame("feed", 0).run, 0);
  assert.equal(poseFrame("idle", 0).open, 1);
});

test("低头伸舌、抬头收舌，三口后停顿吞咽，切换动作时不重新伸舌", () => {
  const lap = poseFrame("feed", 0);

  const lift = poseFrame("feed", 0.4);

  const swallow = poseFrame("feed", 2.4);

  assert.equal(lap.lick, 1);
  assert.equal(lift.lick, 0);
  assert.ok(lap.nod > lift.nod && lift.nod > swallow.nod);
  assert.equal(poseFrame("feed", 0.8).lick, 1);
  assert.equal(poseFrame("feed", 1.6).lick, 1);
  assert.equal(swallow.lick, 0);
  assert.equal(poseFrame("feed", 3.2).lick, 1);
  assert.equal(poseFrame("idle", 0.44, lift, 0.04).lick, 0);
});

test("睡觉从趴下开始，两侧交替翻身，起身时逐步收回", () => {
  const idle = poseFrame("idle", 28);

  const start = poseFrame("rest", 28, idle);

  const turning = poseFrame("rest", 30.6, start);

  const right = poseFrame("rest", 32, turning);

  assert.equal(start.roll, 0);
  assert.ok(turning.roll > 0 && turning.roll < 1);
  assert.equal(right.roll, 1);
  assert.equal(poseFrame("rest", 39, right).roll, 0);
  assert.equal(poseFrame("rest", 44, right).roll, -1);
  assert.equal(poseFrame("rest", 52, right).roll, 0);
  const wake = poseFrame("idle", 32.04, right, 0.04);

  assert.ok(wake.roll > 0 && wake.roll < right.roll);
  assert.equal(poseFrame("idle", 33, wake).roll, 0);
});

test("摸摸会眯眼来回蹭，不打断翻身和舔食", () => {
  const pet = poseFrame("pet", 0.15);

  assert.equal(pet.open, 0);
  assert.ok(pet.nuzzle > 0.9 && poseFrame("pet", 0.7).nuzzle < -0.9);

  for (const pose of [
    "feed",
    "rest"
  ]) {
    const normal = poseFrame(pose, 4);

    const touched = poseFrame(pose, 4, normal, 1, undefined, true);

    assert.equal(touched.pet, 1);
    assert.equal(touched.open, 0);
    assert.equal(touched.roll, normal.roll);
    assert.equal(touched.lick, normal.lick);
    assert.equal(touched.nod, normal.nod);
  }
});
