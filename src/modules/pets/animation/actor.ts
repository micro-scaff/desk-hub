import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import catalog from "../species/catalog";
import models from "../model/models";

type TFrame = Record<string, number>;

interface IActor {
  advance: (input: IAvatarProps, delta: number) => TFrame;
}

// 求解临界阻尼弹簧的位移差，长帧无需重复积分。
function follower(frequency: number): (target: number, dt: number, reset: boolean) => number {
  let position = 0;

  let velocity = 0;

  return (target, dt, reset) => {
    if (reset) {
      position = target;
      velocity = 0;
    }

    const gap = position - target;

    const move = (velocity + frequency * gap) * dt;

    const decay = Math.exp(-frequency * dt);

    position = target + (gap + move) * decay;
    velocity = (velocity - frequency * move) * decay;

    return Math.max(-1, Math.min(1, position - target));
  };
}

function transition(result: TFrame, before: TFrame, progress: number, kind: IAvatarProps["kind"]): void {
  const weight = progress * progress * (3 - 2 * progress);

  const change = result.ParamRun + result.ParamStretch - before.ParamRun - before.ParamStretch;

  const turning = Math.sin(Math.PI * weight) * Math.abs(change);

  const playing = result.ParamPlay;

  for (const key of Object.keys(before)) {
    result[key] ??= 0;
  }

  for (const key of Object.keys(result)) {

    // 道具退场只淡出，避免球滑向画面中央或风车、松果反向回旋。
    const prop = [
      "ParamBallX",
      "ParamBallY",
      "ParamSpin"
    ].includes(key);

    const from = prop && !before.ParamPlay ? result[key] : before[key] ?? 0;

    const to = prop && !playing ? from : result[key];

    result[key] = from + (to - from) * weight;
  }

  // 猫狗从坐姿起身时，远侧后爪先离地再越过腹下。其他物种按自己的支撑期收脚。
  if (turning > 0 && catalog[kind].skeleton === "companion") {
    const support = Math.min(result.ParamLiftFL, result.ParamLiftFR, result.ParamLiftHL, result.ParamLiftHR);

    result.ParamLiftHR = Math.min(48, result.ParamLiftHR + 19 * turning);
    result.ParamLiftFR = Math.min(48, result.ParamLiftFR + 6 * turning);

    // 从坐姿转身时，近侧前爪要越过支撑爪，后脚在前爪落定后再接力。
    const front = change > 0 ? 1 - weight : weight;

    result.ParamLiftFL += 14 * turning * Math.min(1, 2 * front);
    result.ParamLiftHL += 10 * turning * Math.max(0, 1 - 2 * front);

    // 路线可能已处于抬脚期，消除叠加抬脚产生的离地量，保留玩耍起跳的原有高度。
    const extra = Math.min(result.ParamLiftFL, result.ParamLiftFR, result.ParamLiftHL, result.ParamLiftHR) - support;

    result.ParamLiftFL -= extra;
    result.ParamLiftFR -= extra;
    result.ParamLiftHL -= extra;
    result.ParamLiftHR -= extra;
  }
}

/**
 * 为一只宠物创建独立的动作时钟、过渡快照和耳尾跟随状态。
 * @returns 接受当前角色输入和帧间秒数、返回本帧骨骼参数的动作控制器。
 */
export default function actor(): IActor {
  let previous: IAvatarProps | undefined;

  let frame: TFrame = {};

  let before: TFrame = {};

  let time = 0;

  let progress = 1;

  let touch = 0;

  const ears = follower(19);

  const tail = follower(11);

  return {
    advance(input, delta) {
      const same = previous?.kind === input.kind;

      // 悬停时宿主会暂发待机，路线和动作都应停在当前迈步位置。
      if (same && input.paused && !input.reduced && previous && !previous.reduced
        && input.stage === previous.stage && input.petting === previous.petting
        && (input.pose === previous.pose || (input.pose === "idle" && previous.pose === "run" && input.gait === previous.gait))) {
        return frame;
      }

      const still = Boolean(input.reduced || input.paused);

      const dt = still ? 0 : Math.max(0, delta);

      const reset = !same || still;

      if (reset || previous?.pose !== input.pose) {
        before = frame;
        progress = reset ? 1 : 0;
        time = 0;
      } else {
        time += dt;
      }

      const current: TFrame = {
        ParamHeadScale: 1,
        ParamEyeLOpen: 1,
        ParamEyeROpen: 1,
        ParamAngleZ: 0,
        ParamBlush: 0,
        ParamSmile: 0,
        ParamTail: 0,
        ParamMouthOpenY: 0,
        ParamTongue: 0,
        ParamRun: 0,
        ParamPlay: 0,
        ParamFeed: 0,
        ParamRest: 0,
        ParamStretch: 0,
        ParamLiftFL: 0,
        ParamLiftFR: 0,
        ParamLiftHL: 0,
        ParamLiftHR: 0,
        ParamBallX: 0,
        ParamBallY: 0,
        ParamHeadY: 0,
        ...models[input.kind].pose(input, time)
      };

      const pressed = Number(input.petting || input.pose === "pet");

      touch += (pressed - touch) * (reset ? 1 : Math.min(1, dt * 12));
      current.ParamEyeLOpen *= 1 - touch;
      current.ParamEyeROpen *= 1 - touch;
      current.ParamBlush = touch;
      current.ParamSmile = Math.max(touch, current.ParamSmile);

      if (input.pose !== "pet") {
        current.ParamAngleZ += (input.pose === "idle" ? 5 : 2) * Math.sin(time * 5.6) * touch;
      }

      current.ParamHeadScale -= 0.035 * input.stage;

      // 小蛇需要先舒展盘起的身体，停下时再缓慢收尾。
      const moving = input.pose === "run" || before.ParamRun > 0;

      const rate = (moving ? catalog[input.kind].motion.transitionRate : undefined) ?? (input.pose === "run" ? 6 : 4.5);

      progress = Math.min(1, progress + dt * rate);

      if (progress < 1) {
        transition(current, before, progress, input.kind);
      }

      current.ParamGrow = input.stage / 2;
      current.ParamSpring = ears(current.ParamAngleZ / 14 + current.ParamHeadY / 60, dt, reset);
      current.ParamTailLag = tail(current.ParamTail, dt, reset);
      previous = input;
      frame = current;

      return current;
    }
  };
}
