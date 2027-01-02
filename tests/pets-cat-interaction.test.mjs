/** 逐龄核对奶糖的互动姿势、手掌位置、进食和扑球接触。 */
import assert from "node:assert/strict";
import test from "node:test";

import animator from "@/modules/pets/model/cat/animator";
import parts from "@/modules/pets/model/cat/parts";
import profiles from "@/modules/pets/model/cat/stages/profiles";

import inspect from "./helpers/inspectPet.mjs";

for (const [
  stage,
  spec
] of profiles.entries()) {

  /**
   * 从实际动画时钟截取一帧，以模型内的秒数对齐不同年龄的节奏。
   * @param catAction 庭院试播动作。
   * @param time 动作内时间，单位为秒。
   * @param preview 是否使用庭院试播，关闭时按桌面拖拽输入。
   * @returns 当前骨架及可供投影的各部件。
   */
  function at(catAction, time, preview = true) {
    const actor = animator();

    const input = {
      kind: "cat",
      stage,
      pose: "idle",
      scene: preview ? "garden" : "desktop",
      catAction: preview ? catAction : undefined,
      gesture: preview ? undefined : "carry"
    };

    actor.advance(input, 0);
    const frame = actor.advance(input, time / spec.tempo);

    return {
      frame,
      shape: parts(frame, stage)
    };
  }

  test(`阶段 ${stage} 抚摸先低头再沉肩，蹭手迎头回摆，撒娇两次抬掌并由远掌支撑`, () => {
    const pet = at("pet", .39).frame;

    const rub = at("nuzzle", .39).frame;

    assert.ok(pet.headY > rub.headY + 8 && pet.front > 0 && rub.front < 0);
    assert.ok(pet.eyeR < .1 && at("pet", 2.48).frame.eyeR > .86);
    assert.ok(at("pet", .51).frame.front > at("pet", .17).frame.front);
    assert.ok(rub.yaw > .56 && at("nuzzle", 1.38).frame.yaw < -.56);
    assert.ok(Math.abs(pet.shift) < Math.abs(rub.shift));

    for (const t of [
      .48,
      1.53
    ]) {
      const {
        frame
      } = at("cuddle", t);

      assert.ok(frame.sit > .95 && frame.ParamLiftFR > 25 && frame.ParamPressureFL > .9);
      assert.equal(frame.ParamLiftFL + frame.ParamLiftHL + frame.ParamLiftHR, 0);
    }

    assert.equal(at("cuddle", .98).frame.ParamLiftFR, 0);
    assert.equal(at("cuddle", 2.36).frame.mouth, 0);
  });

  test(`阶段 ${stage} 抱起时四掌悬空，挣扎时交替蹬腿，近侧掌不穿过远侧掌`, () => {
    const signs = new Set();

    for (const action of [
      "carry",
      "struggle"
    ]) {
      for (let i = 0; i < 148; i++) {
        const {
          frame, shape
        } = at(action, i / 40);

        assert.equal(frame.drag, 1);

        for (const pair of [
          "F",
          "H"
        ]) {
          const {
            toe
          } = pair === "F" ? spec.arm : spec.haunch;

          const right = shape[`${pair}RPaw`].point(toe, .45);

          const left = shape[`${pair}LPaw`].point(toe, .45);

          assert.ok(right[1] < 208 && left[1] < 208 && right[0] < left[0]);
          assert.ok(Math.hypot(left[0] - right[0], left[1] - right[1]) > 19);
          assert.equal(shape[`${pair}RShade`].alpha + shape[`${pair}LShade`].alpha, 0);
        }

        const diff = frame.ParamLiftFR - frame.ParamLiftFL;

        if (action === "struggle" && Math.abs(diff) > 9) {
          signs.add(Math.sign(diff));
        }
      }
    }

    assert.equal(signs.size, 2);
    assert.ok(at("carry", .96, false).frame.ParamLiftFR > at("carry", .96).frame.ParamLiftFR + 12);
    assert.ok(at("struggle", 2).frame.ParamLiftFR < 8);
  });

  test(`阶段 ${stage} 整轮进食时双爪与食碗分开，只有舌尖三次碰到食物`, async () => {
    const {
      sample, mask
    } = await inspect("cat", stage);

    let contacts = 0;

    let previous = false;

    for (let i = 0; i < 91; i++) {
      sample(stage, "feed", i / 25 / spec.tempo);
      const food = mask("food");

      assert.ok(food.isDisjointFrom(mask("FRPaw", "FLPaw", "FRSock", "FLSock", "lip")));
      const current = !food.isDisjointFrom(mask("tongue"));

      contacts += Number(current && !previous);
      previous = current;
    }

    assert.equal(contacts, 3);
    assert.ok(at("feed", .8).frame.ParamPressureFR > at("feed", 2.95).frame.ParamPressureFR);
  });

  test(`阶段 ${stage} 近侧前掌独自拍球，远掌先落地，回弹衰减后小球平稳衔接下一轮`, async () => {
    const {
      sample, mask
    } = await inspect("cat", stage);

    const hits = [];

    for (let i = 0; i < 75; i++) {
      const time = i / 30;

      sample(stage, "play", time / spec.tempo);
      const ball = mask("ball");

      assert.ok(ball.isDisjointFrom(mask("FLPaw")));

      if (!ball.isDisjointFrom(mask("FRPaw"))) {
        assert.ok(mask("FRPaw").isDisjointFrom(mask("FLPaw")));
        hits.push(i);
      }
    }

    assert.ok(hits.length >= 5 && hits[0] / 30 > .85 && hits.at(-1) / 30 < 1.16);
    assert.equal(hits.at(-1) - hits[0] + 1, hits.length);
    const catching = at("pounce", 1.26).frame;

    assert.ok(catching.ParamPressureFL > .9 && catching.ParamLiftFR > 10);
    assert.equal(at("pounce", 1.46).frame.ParamLiftFR, 0);

    /**
     * 采样球体位置与模型动作参数。
     * @param time 扑球周期内的秒数。
     * @returns 当前帧的骨架与玩具位置。
     */
    const ball = time => {
      return at("pounce", time).frame;
    };

    assert.ok(ball(.72).ballX - ball(.88).ballX > ball(.08).ballX - ball(.24).ballX);
    assert.ok(ball(1.19).ballY < ball(1.68).ballY && ball(1.68).ballY < ball(1.95).ballY);
    assert.equal(ball(2.47).ballX, ball(0).ballX);
    assert.equal(ball(2.47).ballY, ball(0).ballY);
  });
}
