/** 奶糖独立动作时钟，庭院、桌面和二维降级共用相同的姿态求解。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import ease from "../../utils/math/ease";
import type TCatAction from "./TCatAction";
import attention from "./motion/attention";
import blend from "./motion/blend";
import controls from "./motion/controls";
import crossStep from "./motion/crossStep";
import follow from "./motion/follow";
import routeTurn from "./motion/routeTurn";
import sample from "./motion/sample";
import selectAction from "./motion/selectAction";
import spontaneous from "./motion/spontaneous";
import support from "./motion/support";
import profiles from "./stages/profiles";

type TFrame = Record<string, number>;

/** 减少动态效果时直接显示各动作的代表帧，不依赖刷新频率。 */
const poster: Partial<Record<TCatAction, number>> = {
  breathe: .68,
  blink: .56,
  look: .98,
  tail: .43,
  start: .58,
  walk: .36,
  stroll: .24,
  trot: .15,
  run: .2,
  stalk: .5,
  stop: 1.08,
  turn: 1.76,
  meow: .77,
  sit: 1.58,
  rise: 1.74,
  sleep: 1.9,
  stretch: 1.8,
  yawn: 1.3,
  pet: .39,
  nuzzle: .41,
  carry: .67,
  struggle: 1.1,
  lick: 1.91,
  wash: 2.05,
  scratch: 1.5,
  roll: 1.61,
  feed: 1.38,
  pounce: .96,
  cuddle: .44,
  pretend: 1.92
};

/**
 * 悬停时保留已经落地的爪子。鼠标离开后从原来那一步继续走。
 * @param input 当前指令。
 * @param prior 上一次有效输入。
 * @returns 是否可以不更新动作时间和姿态。
 */
function held(input: IAvatarProps, prior?: IAvatarProps): boolean {
  return Boolean(prior && input.paused && !input.reduced && !prior.reduced &&
    prior.stage === input.stage && prior.catAction === input.catAction &&
    prior.catDebug === input.catDebug && prior.gesture === input.gesture && prior.petting === input.petting &&
    (input.pose === prior.pose || (prior.pose === "run" && input.pose === "idle" && prior.gait === input.gait)));
}

/**
 * 每只猫维护自己的时钟与动作快照，避免双宠或同时打开庭院时互相干扰。
 * @returns 根据真实帧间秒数推进动作的控制器。
 */
export default function animator(): { advance: (input: IAvatarProps, delta: number)=>TFrame } {
  const track = follow();

  const focus = attention();

  const place = support();

  const cross = crossStep();

  const pivot = routeTurn();

  const choose = spontaneous();

  let previous: IAvatarProps | undefined;

  let active: TCatAction | undefined;

  let frame: TFrame = {};

  let before: TFrame | undefined;

  let age = 0;

  let clock = 0;

  let changing = 0;

  let turn = 0;

  /**
   * 推进生命节奏和动作节奏，按需叠加光标、路线约束与控制面板输入。
   * @param input 当前宠物形象及动作意图。
   * @param delta 距离上一帧的有效秒数。
   * @returns 可直接驱动猫咪分层网格的数字参数。
   */
  function advance(input: IAvatarProps, delta: number): TFrame {
    if (held(input, previous)) {
      return frame;
    }

    const still = input.reduced || input.paused;

    const reset = Boolean(still || !previous || input.stage !== previous.stage || previous.reduced);

    const dt = still ? 0 : Math.max(0, delta);

    const rate = profiles[input.stage].tempo;

    const target = focus(input, dt);

    const action = choose(target, selectAction(input), dt * rate);

    const changed = active !== action || previous?.gesture !== input.gesture;

    if (reset || input.catAction || input.pose !== "run") {
      turn = 0;
    } else if (previous?.facing && input.facing && previous.facing !== input.facing) {

      // 抵消宿主刚切换的镜像，沿路线起步准备时段换支撑脚。
      turn = 1;
    }

    if (reset || changed) {
      before = reset ? undefined : frame;
      changing = 0;
      age = still ? poster[action] ?? 0 : 0;
    } else {
      age += dt * rate;
    }

    clock = reset ? 0 : clock + dt * rate;

    const next = sample(input, action, age, still ? age : clock);

    place(next, next.walk && !still ? input.gait : undefined, dt);
    track(next, target, action, dt, reset);

    if (before) {
      changing += dt;

      if (blend(next, before, action, changing, Boolean(input.gait), cross)) {
        before = undefined;
      }
    }

    if (turn > 0) {
      turn = Math.max(0, turn - dt / .165);
      next.turn = ease(turn);
      pivot(next, turn);
    }

    controls(next, input.catDebug);
    previous = input;
    active = action;
    frame = next;

    return frame;
  }

  return {
    advance
  };
}
