/** 奶糖在长时间无指令时偶尔梳毛、打哈欠或嬉戏。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type TCatAction from "../TCatAction";

const habits: readonly (readonly TCatAction[])[] = [
  [
    "look",
    "tail",
    "roll",
    "pretend",
    "lick",
    "cuddle"
  ],
  [
    "lick",
    "wash",
    "scratch",
    "roll",
    "stretch",
    "tail",
    "look"
  ],
  [
    "blink",
    "yawn",
    "wash",
    "lick",
    "scratch",
    "pretend",
    "stretch"
  ]
];

/**
 * 每只猫独立抽取小动作与间隔，有人靠近、互动或演示时立刻让出控制。
 * @returns 接收当前指令、主动动作和有效秒数的待机调度器。
 */
export default function spontaneous(): (input: IAvatarProps, action: TCatAction, delta: number) => TCatAction {
  let current: TCatAction = "idle";

  let last: TCatAction = "idle";

  let remaining = 11;

  return (input, action, delta) => {
    if (action !== "idle" || input.preview || input.catAction || input.catDebug || input.gesture ||
      input.reduced || input.petting || input.gaze?.weight) {
      current = "idle";
      remaining = 11;

      return action;
    }

    remaining -= delta;

    if (remaining <= 0) {
      if (current === "idle") {
        const pool = habits[input.stage];

        const next = Math.floor(Math.random() * pool.length);

        current = pool[pool[next] === last ? (next + 1) % pool.length : next];
        last = current;

        // 梳洗、伸展和翻滚都已在第四秒收势，下一轮抬爪前交回待机。
        remaining = 4;
      } else {
        current = "idle";
        remaining = 11 + 3 * input.stage + 9 * Math.random();
      }
    }

    return current;
  };
}
