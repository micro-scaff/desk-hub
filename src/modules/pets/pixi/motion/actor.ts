import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import models from "../../species/models";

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

function transition(result: TFrame, before: TFrame, progress: number): void {
  const weight = progress * progress * (3 - 2 * progress);

  const change = result.ParamRun + result.ParamStretch - before.ParamRun - before.ParamStretch;

  const turning = Math.sin(Math.PI * weight) * Math.abs(change);

  const playing = result.ParamPlay;

  for (const key of Object.keys(before)) {
    result[key] ??= 0;
  }

  for (const key of Object.keys(result)) {

    // 只改变小球的可见度，避免切换姿势时滑向画面中央。
    const ball = key === "ParamBallX" || key === "ParamBallY";

    const from = ball && !before.ParamPlay ? result[key] : before[key] ?? 0;

    const to = ball && !playing ? from : result[key];

    result[key] = from + (to - from) * weight;
  }

  // 从坐姿起身或收脚时，远侧后爪先离地再越过腹下。
  if (turning > 0) {
    result.ParamLiftHR = Math.min(48, result.ParamLiftHR + 23 * turning);
    result.ParamLiftHL += 5 * turning;
    result.ParamLiftFL += 4 * turning;
    result.ParamLiftFR = Math.min(48, result.ParamLiftFR + 8 * turning);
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
      progress = Math.min(1, progress + dt * (input.pose === "run" ? 6 : 4.5));

      if (progress < 1) {
        transition(current, before, progress);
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
