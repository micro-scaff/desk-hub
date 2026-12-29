/** 用实际正交相机投影可见网格，防止换造型后耳尖、脚掌或尾巴超出透明画布。 */
import {
  Box3,
  Matrix4,
  Mesh,
  Vector3
} from "three";

import assert from "node:assert/strict";
import test from "node:test";

import preset from "@/modules/pets/model3d/config/preset";
import createPet from "@/modules/pets/model3d/generation/createPet";
import createCamera from "@/modules/pets/model3d/renderer/createCamera";
import poseFrame from "@/modules/pets/utils/poseFrame";

function projectedExtent(root, camera) {
  const matrix = new Matrix4();

  const point = new Vector3();

  let extent = 0;

  root.updateMatrixWorld(true);
  root.traverseVisible(part => {
    if (!(part instanceof Mesh)) {
      return;
    }

    matrix.multiplyMatrices(camera, part.matrixWorld);
    const positions = part.geometry.getAttribute("position");

    const bend = part.material.uniforms.flexion.value;

    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i);

      if (bend) {
        point.z += bend * (1 - point.y ** 2) ** 2;
      }

      point.applyMatrix4(matrix);
      extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
    }
  });

  return extent;
}

function verifyContacts(pet, camera, paws, input) {
  const direction = input.facing === "left" ? -1 : 1;

  for (const half of [
    0,
    1
  ]) {
    const anchors = [];

    for (let i = 0; i <= 16; i++) {
      const phase = (half - 0.5 + i / 16) * Math.PI;

      pet.pose(input, poseFrame("run", 0, undefined, 1, phase), 0);
      pet.root.updateMatrixWorld(true);
      assert.ok(direction * pet.root.rotation.y > 1.2);

      for (const [
        index,
        paw
      ] of paws.entries()) {
        const floor = new Box3().setFromObject(paw, true).min.y;

        if (Math.floor(index / 2) === half) {
          const point = new Vector3().setFromMatrixPosition(paw.matrixWorld).project(camera);

          const x = point.x / 2 + direction * i / 32 * 0.6;

          anchors[index] ??= x;
          assert.ok(Math.abs(x - anchors[index]) < 0.0001, `${paw.name} 落地滑动`);
          assert.ok(Math.abs(floor - 0.04) < 0.002, `${paw.name} 未落地`);
        } else if (i === 8) {
          assert.ok(floor > 0.25, `${paw.name} 应提脚前摆`);
        }
      }
    }
  }
}

for (const kind of [
  "cat",
  "dog"
]) {
  test(`三维 ${kind} 在七种动作的不同视角下均完整入镜`, () => {
    const camera = createCamera();

    camera.updateMatrixWorld();
    const projection = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

    const pet = createPet(preset(kind), kind === "cat");

    const input = {
      scene: "garden",
      stage: 0,
      preview: true,
      facing: "right",
      kind
    };

    try {
      for (const pose of [
        "idle",
        "run",
        "pet",
        "feed",
        "play",
        "rest",
        "stretch"
      ]) {

        // 左右侧卧时耳尖和脚掌的投影不同，分别检查。
        for (const time of [
          0.16,
          0.27,
          2.72,
          3.8,
          14.6,
          16
        ]) {
          for (let angle = -180; angle < 180; angle += 15) {
            pet.pose(input, poseFrame(pose, time), angle);
            const extent = projectedExtent(pet.root, projection);

            assert.ok(extent > 0 && extent < 0.99, `${pose} ${time} 秒 ${angle}°，投影范围 ${extent}`);
          }
        }
      }

      for (const from of [
        "rest",
        "stretch"
      ]) {
        for (const delta of [
          0.025,
          0.05,
          0.075
        ]) {
          const transition = poseFrame("run", 2.72, poseFrame(from, 2.72), delta);

          for (let angle = -90; angle <= 90; angle += 15) {
            pet.pose(input, transition, angle);
            assert.ok(projectedExtent(pet.root, projection) < 0.99, `${from} 起身，${angle}°`);
          }
        }
      }
    } finally {
      pet.root.dispose();
    }
  });

  test(`三维 ${kind} 各阶段都能舔到碗内食物，抬头或睡着后收舌`, () => {
    const pet = createPet(preset(kind), kind === "cat");

    const tongue = pet.root.getObjectByName("tongue");

    try {
      for (const stage of [
        0,
        1,
        2
      ]) {
        const input = {
          scene: "garden",
          stage,
          kind
        };

        for (const t of [
          0,
          0.8,
          1.6
        ]) {
          pet.pose(input, poseFrame("feed", t), 0);
          pet.root.updateMatrixWorld(true);
          const bounds = new Box3().setFromObject(tongue, true);

          assert.ok(tongue.visible);
          assert.ok(bounds.max.y - bounds.min.y > 0.35);
          assert.ok(bounds.min.y > 0.45 && bounds.min.y < 0.56);
          assert.ok(bounds.min.x > -0.35 && bounds.max.x < 0.45);
          assert.ok(bounds.max.z > 1.4 && bounds.max.z < 1.85);
        }

        pet.pose(input, poseFrame("feed", 0.4), 0);
        assert.ok(!tongue.visible);
        pet.pose(input, poseFrame("rest", 4, undefined, 1, undefined, true), 0);
        assert.ok(!tongue.visible);
      }
    } finally {
      pet.root.dispose();
    }
  });

  test(`三维 ${kind} 左右行进时对角交替，支撑脚抵消桌面位移`, () => {
    const camera = createCamera();

    camera.updateMatrixWorld();
    const pet = createPet(preset(kind), kind === "cat");

    const paws = [
      "front-left",
      "hind-right",
      "front-right",
      "hind-left"
    ].map(name => {
      return pet.root.getObjectByName(name);
    });

    try {
      for (const facing of [
        "left",
        "right"
      ]) {
        const input = {
          kind,
          facing,
          scene: "desktop",
          stage: 0
        };

        verifyContacts(pet, camera, paws, input);
      }
    } finally {
      pet.root.dispose();
    }
  });
}
