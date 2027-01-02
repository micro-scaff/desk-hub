/** 验证桌面路线投影到分龄原画后的支撑点、腾空行程和实际绘制顶点。 */
import assert from "node:assert/strict";
import test from "node:test";

import createAnimator from "@/modules/pets/animation/createAnimator";
import createRig from "@/modules/pets/model/rig/createRig";
import kinds from "@/modules/pets/species/kinds";
import preset from "@/modules/pets/species/preset";

import inspect from "./helpers/inspectPet.mjs";
import petAtlas from "./helpers/petAtlas.mjs";

// 坐姿、捧食和展膜的原画有悬空前掌。它们仍需随动，但不承受体重。
const held = {
  "hamster/1": "FL FR",
  "hamster/2": "FL FR",
  "chinchilla/1": "FL FR",
  "hedgehog/0": "FL FR",
  "ferret/0": "FR",
  "squirrel/0": "FL FR",
  "squirrel/2": "FL FR",
  "sugar-glider/1": "FL FR",
  "sugar-glider/2": "FL FR",
  "capybara/0": "FL"
};

/**
 * 将图集中的末端标记定位到实际提交给 PixiJS 的最近网格顶点。
 * @param range 顶点缓冲中的图层范围。
 * @param box 分件在中立姿势下的局部外框。
 * @param bone 图集记录的根关节和末端坐标。
 * @param part 该图层在本阶段使用的投影和网格密度。
 * @returns 顶点的横坐标在交错缓冲中的下标。
 */
function nearest(range, box, bone, part) {
  const col = Math.round((bone[2] - box[0]) / box[2] * part.columns);

  const row = Math.round((bone[3] - box[1]) / box[3] * part.rows);

  const x = Math.max(0, Math.min(part.columns, col));

  const y = Math.max(0, Math.min(part.rows, row));

  const index = y * (part.columns + 1) + x;

  assert.ok(index < range.count);

  return (range.offset + index) * 8;
}

/**
 * 隔离真实纹理验证分件可见，保留各阶段原画实际露出的前后掌、飞羽或尾尖。
 * @param kind 物种。
 * @param stage 年龄序号。
 * @param source 当前年龄的正式图集与网格。
 * @returns 逐层跟踪的末端与着地状态。
 */
async function probes(kind, stage, source) {
  const {
    atlas, rig
  } = source;

  const {
    layers, mask
  } = await inspect(kind, stage, source);

  const tracks = [];

  const free = new Set((held[`${kind}/${stage}`] ?? "").split(" "));

  rig.update({}, preset(kind), false, state => {
    for (const [
      name,
      bone
    ] of Object.entries(atlas.skin.bones)) {
      const foot = (/^(?:Foot|[FH])[LR]$/u).test(name);

      if (!foot && !name.startsWith("Wing") && !(kind === "snake" && name === "Tail")) {
        continue;
      }

      const id = foot ? `Base_Leg${name}` : `Base_${name}`;

      const layer = atlas.layers.find(item => {
        return item.id === id;
      });

      assert.equal(layer?.bone, name, id);

      const at = nearest(layers.get(id), layer.box, bone, state[id]);

      const bearing = foot && kind !== "parrot" && !free.has(name);

      tracks.push({
        id,
        bone,
        at,
        bearing,
        lift: `ParamLift${name.replace("Foot", "")}`,
        contacts: 0,
        swings: 0,
        floor: -Infinity,
        peak: Infinity,
        min: Infinity,
        max: -Infinity
      });
    }
  });

  for (const {
    id
  } of tracks) {
    assert.ok(mask(id).size > 0, `${stage} ${id} 纹理不可见`);
  }

  const required = kind === "snake" ? "Base_Tail" : (kind === "parrot" ? "Base_WingL" : "Base_Leg");

  assert.ok(tracks.some(item => {
    return item.id.startsWith(required);
  }), `${stage} 缺少 ${required}`);

  return tracks;
}

/**
 * 同时检查绘制顶点和精确的关节末端。网格有离散误差，末端应锁在同一世界坐标。
 * @param track 当前分件的累计记录。
 * @param rig 已完成本帧提交的网格。
 * @param part 已套用换皮动画的关节投影。
 * @param frame 路线动作参数。
 * @param distance 世界坐标中已经走过的逻辑像素数。
 * @param label 出错时用于定位的年龄、动作帧与分件。
 * @returns {void} 无返回值。
 */
function observe(track, rig, part, frame, distance, label) {
  const {
    at, bone
  } = track;

  const x = rig.vertices[at];

  const y = rig.vertices[at + 1];

  assert.ok(rig.vertices[at + 7] > 0 && Number.isFinite(x + y), label);

  if (track.last) {
    assert.ok(Math.hypot(x - track.last.x, y - track.last.y) < 9, `${label} 末端突跳`);
  }

  track.last = {
    x,
    y
  };
  track.min = Math.min(track.min, y);
  track.max = Math.max(track.max, y);

  if (!track.bearing) {
    return;
  }

  const lift = frame[track.lift];

  assert.ok(Number.isFinite(lift), `${label} 缺少抬脚参数`);

  if (lift > 0) {
    track.anchor = undefined;
    track.swings++;
    track.peak = Math.min(track.peak, y);

    return;
  }

  const [
    u,
    v
  ] = part.point(bone[2], bone[3]);

  const world = u + distance;

  const vertex = x + distance;

  track.anchor ??= {
    world,
    v,
    vertex,
    y
  };

  const {
    anchor
  } = track;

  assert.ok(Math.hypot(world - anchor.world, v - anchor.v) < .001, `${label} 支撑点滑移`);
  assert.ok(Math.hypot(vertex - anchor.vertex, y - anchor.y) < .75, `${label} 足端网格滑移`);
  track.contacts++;
  track.floor = Math.max(track.floor, y);
}

for (const kind of kinds) {

  // 奶糖的三段腿链和落点已有猫咪专项验证。
  if (kind === "cat") {
    continue;
  }

  test(`${kind} 三龄基础骨架的承重足抵消桌面路程，悬掌、翼尖和尾尖连续随动`, async () => {
    await Promise.all([
      0,
      1,
      2
    ].map(async stage => {
      const source = petAtlas(kind, stage);

      const rig = createRig(kind, source.atlas, stage);

      const coat = preset(kind);

      const tracks = await probes(kind, stage, {
        ...source,
        rig
      });

      const {
        advance
      } = createAnimator(kind);

      let turns = 0;

      const gait = {
        period: 620,
        phase: () => {
          return turns * 2 * Math.PI;
        }
      };

      const input = {
        kind,
        stage,
        gait,
        pose: "run",
        scene: "desktop"
      };

      // 一整段路线。企鹅在此段仍在踏步，滑行动作由腹部接替支撑。
      for (let i = 0; i <= 144; i++) {
        turns = i / 144;
        const distance = turns * 256 * .6;

        const frame = advance(input, .62 / 144);

        // 过渡前半程和分层动作继续使用这套骨架。独立动作曲面由 pets-action-art 验证。
        rig.update({
          ...frame,
          ParamActionArt: 0
        }, coat, false, state => {
          for (const track of tracks) {
            observe(track, rig, state[track.id], frame, distance, `${stage} 第 ${i} 帧 ${track.id}`);
          }
        });
      }

      for (const track of tracks) {
        const label = `${stage} ${track.id}`;

        assert.ok(track.max - track.min > 1.5, `${label} 缺少上下运动`);

        if (track.bearing) {
          assert.ok(track.floor - track.peak > 1.5, `${label} 回摆脚未离地`);
          assert.ok(track.contacts > 5 && track.swings > 5, `${label} 缺少交替支撑和回摆`);
        }
      }
    }));
  });
}
