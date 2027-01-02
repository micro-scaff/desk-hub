/** 协调骨架姿态、互动表情及动作过渡。 */
import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import catalog from "../species/catalog";
import template from "../model/models";
import express from "./express";
import placeFeet from "./placeFeet";
import transition from "./transition";

type TFrame = Record<string, number>;

interface IActor {
  advance: (input: IAvatarProps, delta: number) => TFrame;
}

/**
 * 求解临界阻尼弹簧的位移差，长帧无需重复积分。
 * @param frequency 弹簧响应频率。
 * @returns 跟随目标并计算位移差的函数。
 */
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

  const place = placeFeet();

  return {

    /**
     * 采样当前模板姿态并叠加交互反馈。
     * @param input 当前物种、姿态与路线信息。
     * @param delta 距上一帧的秒数。
     * @returns 当前帧的关节及道具参数。
     */
    advance(input, delta) {
      const same = previous?.kind === input.kind;

      // 悬停时宿主会暂发待机，路线和动作都应停在当前迈步位置。
      if (same && input.paused && !input.reduced && previous && !previous.reduced
        && input.gesture === previous.gesture && input.stage === previous.stage && input.petting === previous.petting
        && (input.pose === previous.pose || (input.pose === "idle" && previous.pose === "run" && input.gait === previous.gait))) {
        return frame;
      }

      const still = Boolean(input.reduced || input.paused);

      const dt = still ? 0 : Math.max(0, delta);

      const reset = !same || still;

      if (reset || previous?.pose !== input.pose || previous?.gesture !== input.gesture) {
        before = frame;
        progress = reset ? 1 : 0;
        time = 0;
      } else if (input.pose !== "run" || progress === 1 || catalog[input.kind].skeleton !== "companion") {

        // 预览先完成原地起身，再开始第一步。桌面行进仍由路线时钟控制。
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
        ...template(input.kind).pose(input, time)
      };

      place(current, input.pose === "run" && !still ? input.gait : undefined, dt);

      const pressed = Number(input.petting || input.pose === "pet");

      touch += (pressed - touch) * (reset ? 1 : Math.min(1, dt * 12));
      current.ParamEyeLOpen *= 1 - touch;
      current.ParamEyeROpen *= 1 - touch;
      current.ParamBlush = touch;
      current.ParamSmile = Math.max(touch, current.ParamSmile);

      if (input.pose !== "pet") {
        current.ParamAngleZ += (input.pose === "idle" ? 5 : 2) * Math.sin(time * 5.6) * touch;
      }

      express(input, current, time);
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
