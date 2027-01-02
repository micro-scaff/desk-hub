/** 将庭院动作槽位转换为养成场景，同时保留物种自己的动作指令。 */
import type TModelAction from "../types/action/TModelAction";
import type IAvatarProps from "../types/avatar/IAvatarProps";

const gestures: Partial<Record<NonNullable<IAvatarProps["gesture"]>, TModelAction>> = {
  carry: "struggle",
  tickle: "cuddle",
  yawn: "yawn"
};

const poses: Partial<Record<TModelAction, IAvatarProps["pose"]>> = {
  walk: "run",
  stroll: "run",
  trot: "run",
  run: "run",
  stalk: "run",
  start: "run",
  stop: "run",
  sleep: "rest",
  pretend: "rest",
  stretch: "stretch",
  pet: "pet",
  nuzzle: "pet",
  feed: "feed",
  pounce: "play"
};

/**
 * 试播时保留具体动作，实际照顾和桌面路线使用原场景。
 * @param input 来自绘制宿主的实时输入。
 * @returns 同时携带动作和场景的采样输入。
 */
export default function resolveAction(input: IAvatarProps): IAvatarProps {
  const gesture = input.reduced ? undefined : input.gesture;

  const action = input.action ?? (gesture && gestures[gesture]);

  return action ? {
    ...input,
    action,
    pose: poses[action] ?? "idle"
  } : input;
}
