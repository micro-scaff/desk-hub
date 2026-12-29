/** 检查角色参数、图案复现、姿态过渡和三维资源生命周期。 */
import {
  Mesh
} from "three";

import assert from "node:assert/strict";
import test from "node:test";

import preset from "@/modules/pets/procedural2d/config/preset";
import valid from "@/modules/pets/procedural2d/config/valid";
import markings from "@/modules/pets/procedural2d/generation/markings";
import modelPreset from "@/modules/pets/model3d/config/preset";
import modelValid from "@/modules/pets/model3d/config/valid";
import createPet from "@/modules/pets/model3d/generation/createPet";
import mount from "@/modules/pets/model3d/renderer/mount";
import poseFrame from "@/modules/pets/utils/poseFrame";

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

test("拒绝错误版本、超范围角度、无效色值，局部毛色开关允许空值", () => {
  const cat = preset("cat");

  const dog = modelPreset("dog");

  assert.ok(valid({
    ...cat,
    paws: ""
  }));
  assert.ok(!valid({
    ...cat,
    seed: 1.2
  }));
  assert.ok(!valid({
    ...cat,
    intensity: -1
  }));
  assert.ok(!valid({
    ...cat,
    pattern: "unknown"
  }));
  assert.ok(modelValid({
    ...dog,
    angle: -180
  }));
  assert.ok(!modelValid({
    ...dog,
    angle: 181
  }));

  for(const [
    check,
    value
  ] of [
      [
        valid,
        cat
      ],
      [
        modelValid,
        dog
      ]
    ]) {
    assert.ok(!check(null));
    assert.ok(!check({
      ...value,
      generator: 2
    }));
    assert.ok(!check({
      ...value,
      base: "red"
    }));
    assert.ok(!check({
      ...value,
      eyes: undefined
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

test("三维角色不共享关节，桌面方向独立于预览角度，释放幂等", () => {
  const cat = createPet(modelPreset("cat"), true);

  const dog = createPet(modelPreset("dog"), false);

  const input = {
    scene: "garden",
    facing: "right",
    stage: 0
  };

  const motion = poseFrame("idle", 0);

  const released = [];

  let meshCount = 0;

  cat.root.traverse(part => {
    if (!(part instanceof Mesh)) {
      return;
    }

    meshCount++;
    part.material.addEventListener("dispose", () => {
      released.push("material");
    });
    part.geometry.addEventListener("dispose", () => {
      released.push("geometry");
    });
  });
  assert.ok(meshCount > 10);
  cat.pose(input, motion, 90);
  assert.equal(cat.root.rotation.y, 0);
  cat.pose({
    ...input,
    preview: true
  }, motion, 90);
  assert.equal(cat.root.rotation.y, Math.PI / 2);
  assert.equal(dog.root.rotation.y, 0);
  cat.pose({
    ...input,
    scene: "desktop"
  }, motion, 90);
  const angle = cat.root.rotation.y;

  cat.pose({
    ...input,
    scene: "desktop"
  }, motion, -120);
  assert.equal(cat.root.rotation.y, angle);
  cat.root.dispose();
  cat.root.dispose();
  assert.equal(cat.root.children.length, 0);
  assert.equal(released.length, meshCount * 2);
  assert.ok(dog.root.children.length > 0);
  dog.root.dispose();
});

test("设备不支持 WebGL 2 时向宿主说明原因，不依赖已存在的预览资源", () => {
  assert.throws(() => {
    mount({
      getContext: type => {
        assert.equal(type, "webgl2");

        return null;
      }
    }, assert.fail);
  }, /WebGL 2/u);
});
