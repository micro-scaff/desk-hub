/** 在正式图集和运行时顶点缓冲上验证动作补绘的投影、交接、镜像和底色。 */
import assert from "node:assert/strict";
import test from "node:test";

import createAnimator from "@/modules/pets/animation/createAnimator";
import createRig from "@/modules/pets/model/rig/createRig";
import kinds from "@/modules/pets/species/kinds";
import preset from "@/modules/pets/species/preset";

import petAtlas from "./helpers/petAtlas.mjs";

const poses = [
  "Walk",
  "Run",
  "Roll",
  "Sleep"
];

/**
 * 从实际提交的顶点读取可见主体，补绘时其余分件与道具必须全部隐藏。
 * @param rig 已更新到当前帧的网格。
 * @param label 物种、年龄和采样位置。
 * @returns 当前动作层的名称，常规分件返回空字符串。
 */
function subject(rig, label) {
  const visible = rig.ranges.filter(({
    id, offset
  }) => {
    return id !== "Shadow" && rig.vertices[offset * 8 + 7] > 0;
  });

  const art = visible.find(({
    id
  }) => {
    return id.startsWith("Base_Action");
  });

  if (art) {
    assert.equal(visible.length, 1, `${label} 补绘与其他图层同时显示`);
    assert.equal(rig.vertices[art.offset * 8 + 7], 1, label);

    return art.id;
  }

  assert.ok(visible.some(({
    id
  }) => {
    return id === "Base_Body";
  }), `${label} 主体消失`);

  return "";
}

/**
 * 比较中心对称顶点的中点位移。整体平移、旋转或缩放时所有中点一致，局部关节运动才会产生差异。
 * @param before 动作起始网格。
 * @param after 动作内采样的网格。
 * @returns 相对四角基准测得的最大局部变化，单位为逻辑像素。
 */
function deformation(before, after) {
  let peak = 0;

  const end = before.length - 8;

  for (let axis = 0; axis < 2; axis++) {
    const base = after[axis] + after[end + axis] - before[axis] - before[end + axis];

    for (let i = 8; i <= end / 2; i += 8) {
      const a = i + axis;

      const b = end - i + axis;

      const delta = after[a] + after[b] - before[a] - before[b];

      peak = Math.max(peak, Math.abs(delta - base) / 2);
    }
  }

  return peak;
}

/**
 * 同一张动作原画的三角形必须保持绕序，包含靠近掌尖的透明网格。
 * @param rig 已完成关节和朝向投影的模型。
 * @param label 检查的物种、分龄和动作。
 * @param left 是否已左右镜像。
 * @returns {void} 无返回值。
 */
function checkWinding(rig, label, left = false) {
  const {
    indices, vertices: v
  } = rig;

  let minimum = Infinity;

  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 8;

    if (v[a + 7] !== 1) {
      continue;
    }

    const b = indices[i + 1] * 8;

    const c = indices[i + 2] * 8;

    const cross = (v[b] - v[a]) * (v[c + 1] - v[a + 1]) - (v[c] - v[a]) * (v[b + 1] - v[a + 1]);

    minimum = Math.min(minimum, left ? -cross : cross);
  }

  assert.ok(Number.isFinite(minimum) && minimum > 0, `${label} 动作网格折叠或退化 ${minimum}`);
}

/**
 * 分别推进庭院四个动作，检查实际网格形变以及换向、换色后的顶点。
 * @param rig 当前年龄的正式网格。
 * @param input 庭院试播参数。
 * @param layer 待验证的图集分件。
 * @param label 物种与年龄。
 * @returns {void} 无返回值。
 */
function preview(rig, input, layer, label) {
  const {
    id, action, floor, tone
  } = layer;

  assert.equal(id, `Base_Action${action}`, label);
  assert.equal(layer.bone, "body", label);
  assert.equal(tone.length, 3, label);

  assert.equal(floor.length, 40, label);
  assert.ok(Math.min(...floor) >= 0 && Math.max(...floor) <= 1 && Math.max(...floor) > .9, label);

  const {
    offset, count
  } = rig.ranges.find(part => {
    return part.id === id;
  });

  const start = offset * 8;

  const end = start + count * 8;

  const {
    advance
  } = createAnimator(input.kind);

  const pet = {
    ...input,
    action: action.toLowerCase()
  };

  rig.update(advance(pet, 0), undefined, false);
  assert.equal(subject(rig, label), id, label);
  checkWinding(rig, `${label} ${action} 起始帧`);
  const initial = rig.vertices.slice(start, end);

  let peak = 0;

  let frame;

  for (const delta of [
    .13,
    .26,
    .43
  ]) {
    frame = advance(pet, delta);
    rig.update(frame, undefined, false);
    assert.equal(subject(rig, label), id, label);
    checkWinding(rig, `${label} ${action} 行进帧`);
    peak = Math.max(peak, deformation(initial, rig.vertices.subarray(start, end)));
  }

  assert.ok(Number.isFinite(peak) && peak > .01, `${label} ${action} 缺少局部形变 ${peak}`);

  const right = rig.vertices.slice(start, end);

  assert.equal(right[4], 1, label);
  rig.update(frame, {
    ...preset(input.kind),
    base: "#2050a0"
  }, true);
  checkWinding(rig, `${label} ${action} 镜像`, true);
  assert.ok(rig.vertices[start + 4] < 1, `${label} ${action} 底色未更新`);

  for (let i = 0; i < right.length; i += 8) {
    const dx = right[i] + rig.vertices[start + i] - 256;

    const dy = right[i + 1] - rig.vertices[start + i + 1];

    // 先约束、再镜像，仅保留顶点缓冲写入时的单精度舍入误差。
    assert.ok(Math.abs(dx) < .0001 && Math.abs(dy) < .0001, `${label} ${action} 镜像偏移`);
  }
}

/**
 * 桌面路线按起步周期选姿势。悬停时宿主暂发待机，恢复后继续同一路线。
 * @param rig 当前年龄的正式网格。
 * @param input 角色参数。
 * @param label 物种与年龄。
 * @returns {void} 无返回值。
 */
function travel(rig, input, label) {
  for (const initialPeriod of [
    830,
    480
  ]) {
    let phase = .24;

    const gait = {
      initialPeriod,
      period: initialPeriod,
      phase: () => {
        return phase;
      }
    };

    const route = {
      ...input,
      pose: "run",
      scene: "desktop",
      gait
    };

    const {
      advance
    } = createAnimator(input.kind);

    const id = initialPeriod === 830 ? "Base_ActionWalk" : "Base_ActionRun";

    rig.update(advance(route, 0), undefined, false);
    assert.equal(subject(rig, label), id, label);
    const range = rig.ranges.find(item => {
      return item.id === id;
    });

    const active = rig.vertices.subarray(range.offset * 8, (range.offset + range.count) * 8);

    const before = new Float32Array(active);

    rig.update(advance({
      ...route,
      pose: "idle",
      paused: true
    }, 2), undefined, false);
    assert.deepEqual(active, before, `${label} 暂停后仍在运动`);
    phase += 1.1;
    gait.period = initialPeriod === 830 ? 480 : 830;
    rig.update(advance(route, .09), undefined, false);
    assert.equal(subject(rig, label), id, label);
    assert.notDeepEqual(active, before, `${label} 恢复后未继续路线`);
  }
}

/**
 * 从真实进食画面切入行走，在交接过程中连续打断，最后返回常规分件。
 * @param rig 当前年龄的正式网格。
 * @param atlas 含原画分件和进食道具的图集清单。
 * @param input 庭院试播参数。
 * @param label 物种与年龄。
 * @returns {void} 无返回值。
 */
function interrupt(rig, atlas, input, label) {
  const {
    advance
  } = createAnimator(input.kind);

  const feed = {
    ...input,
    action: "feed"
  };

  advance(feed, 0);
  rig.update(advance(feed, .6), undefined, false);
  assert.equal(subject(rig, label), "", label);
  assert.ok(atlas.layers.some((layer, index) => {
    return !layer.bone && layer.id !== "Shadow" && layer.id !== "Nose_Tongue"
      && rig.vertices[rig.ranges[index].offset * 8 + 7] > 0;
  }), `${label} 进食动作缺少道具`);

  const walk = {
    ...input,
    action: "walk"
  };

  rig.update(advance(walk, .01), undefined, false);
  assert.equal(subject(rig, label), "", label);
  rig.update(advance(walk, .25), undefined, false);
  assert.equal(subject(rig, label), "Base_ActionWalk", label);

  for (const action of [
    "roll",
    "run",
    "sleep",
    "roll",
    "sleep"
  ]) {
    const pet = {
      ...input,
      action
    };

    for (const dt of [
      .015,
      .04,
      .06
    ]) {
      rig.update(advance(pet, dt), undefined, false);
      assert.ok(subject(rig, label), `${label} 切换 ${action} 时闪回常规分件`);
    }
  }

  rig.update(advance({
    ...input,
    action: "sleep"
  }, .45), undefined, false);
  assert.equal(subject(rig, label), "Base_ActionSleep", label);
  rig.update(advance(input, .45), undefined, false);
  assert.equal(subject(rig, label), "", label);
}

for (const kind of kinds) {
  if (kind === "cat") {
    continue;
  }

  test(`${kind} 三龄动作曲面独立形变，试播和桌面切换时只有一个主体`, () => {
    for (const stage of [
      0,
      1,
      2
    ]) {
      const {
        atlas
      } = petAtlas(kind, stage);

      const rig = createRig(kind, atlas, stage);

      const input = {
        kind,
        stage,
        pose: "idle",
        scene: "garden"
      };

      const label = `${kind}/${stage}`;

      const art = atlas.layers.filter(layer => {
        return layer.action;
      });

      assert.equal(art.length, poses.length, label);
      assert.deepEqual(new Set(art.map(layer => {
        return layer.action;
      })), new Set(poses), label);
      assert.equal(new Set(art.map(layer => {
        return layer.frame.join(",");
      })).size, poses.length, `${label} 多个动作指向同一格纹理`);

      for (const layer of art) {
        preview(rig, input, layer, label);
      }

      travel(rig, input, label);
      interrupt(rig, atlas, input, label);
    }
  });
}
