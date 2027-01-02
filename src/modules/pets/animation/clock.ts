/** 为独立物种保存时钟、过渡快照和耳尾的惯性状态。 */
import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import actionSource from "../model/rig/actionSource";
import catalog from "../species/catalog";
import resolveAction from "./resolveAction";
import poster from "./poster";
import express from "./express";
import placeFeet from "./placeFeet";
import mix from "./transition";

type TFrame = Record<string, number>;

type TSample = (input: IAvatarProps, time: number, local: number) => TFrame;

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
 * @param sample 物种的动作采样器。
 * @param rates 各年龄的试播速度。
 * @param transition 物种附加的接触与交接约束。
 * @returns 接受当前角色输入和帧间秒数、返回本帧骨骼参数的动作控制器。
 */
export default function clock(sample: TSample, rates: readonly number[], transition = mix): IActor {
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
     * 采样物种的独立姿态并叠加交互反馈。
     * @param source 当前物种、姿态与路线信息。
     * @param delta 距上一帧的秒数。
     * @returns 当前帧的关节及道具参数。
     */
    advance(source, delta) {
      const input = resolveAction(source);

      const same = previous?.kind === input.kind && previous.stage === input.stage;

      // 悬停时宿主会暂发待机，路线和动作都应停在当前迈步位置。
      if (same && input.paused && !input.reduced && previous && !previous.reduced
        && input.action === previous.action && input.gesture === previous.gesture && input.stage === previous.stage && input.petting === previous.petting
        && (input.pose === previous.pose || (input.pose === "idle" && previous.pose === "run" && input.gait === previous.gait))) {
        return frame;
      }

      const still = Boolean(input.reduced || input.paused);

      const dt = still ? 0 : Math.max(0, delta);

      const reset = !same || still || Boolean(previous?.reduced);

      if (reset || previous?.action !== input.action || previous?.pose !== input.pose || previous?.gesture !== input.gesture) {
        before = frame;
        progress = reset ? 1 : 0;
        time = still && input.action ? poster[input.action] : 0;
      } else if (input.pose !== "run" || progress === 1 || !catalog[input.kind].motion.preparation) {

        // 预览先完成原地起身，再开始第一步。桌面行进仍由路线时钟控制。
        time += dt * (input.action ? rates[input.stage] : 1);
      }

      const {
        motion
      } = catalog[input.kind];

      const speed = input.pose === "idle" ? motion.tempo : (input.pose === "run" ? 1 : motion.rates?.[input.pose] ?? 1);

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
        ...sample(input, time * speed, time * motion.tempo)
      };

      place(current, input.pose === "run" && !still ? input.gait : undefined, dt);

      const pressed = Number(input.petting || input.pose === "pet");

      touch += (pressed - touch) * (reset ? 1 : Math.min(1, dt * 12));
      current.ParamEyeLOpen *= 1 - touch;
      current.ParamEyeROpen *= 1 - touch;
      current.ParamBlush = Math.max(touch, current.ParamBlush);
      current.ParamSmile = Math.max(touch, current.ParamSmile);

      if (input.pose !== "pet") {
        current.ParamAngleZ += (input.pose === "idle" ? 5 : 2) * Math.sin(time * 5.6) * touch;
      }

      express(input, current, time);
      current.ParamHeadScale -= 0.035 * input.stage;

      // 移动交接按物种配置放慢，给舒展、落地与收尾预留时间。
      const moving = input.pose === "run" || before.ParamRun > 0;

      const rate = (moving ? motion.transitionRate : undefined) ?? (input.pose === "run" ? 6 : 4.5);

      progress = Math.min(1, progress + dt * rate);

      if (progress < 1) {
        transition(current, before, progress);
      }

      // 切换姿态时只提交一个实体，前半段压低旧姿态，后半段从新姿态舒展。
      const target = actionSource(input);

      const prior = before.ParamActionArt ?? 0;

      const waiting = progress < .5 && prior !== target;

      current.ParamActionArt = waiting ? prior : target;
      current.ParamActionTime = waiting ? before.ParamActionTime ?? 0 : time * speed;

      // 分龄翻滚的时长已包含物种节奏，避免年龄和步频重复作用。
      current.ParamRollTime = waiting ? before.ParamRollTime ?? 0 : time / rates[input.stage];
      current.ParamActionLoad = prior === target || progress >= 1 ? 0 : Math.sin(Math.PI * progress);
      current.ParamGrow = input.stage / 2;
      current.ParamSpring = ears(current.ParamAngleZ / 14 + current.ParamHeadY / 60, dt, reset);
      current.ParamTailLag = tail(current.ParamTail, dt, reset);
      previous = input;
      frame = current;

      return current;
    }
  };
}
