/** 让新的动作从上一帧的真实关节位置过渡，处理中断、落地和翻滚收尾。 */
import type TCatAction from "../TCatAction";
import ease from "../../../utils/math/ease";
import changeSupport from "./changeSupport";
import type crossStep from "./crossStep";
import pulse from "./pulse";

type TFrame = Record<string, number>;

const contact = new Set([
  "ball",
  "food",
  "feed",
  "swallow",
  "paw",
  "scratch",
  "drag",
  "jump",
  "roll",
  "turn",
  "stretch",
  "resting",
  "walk",
  "low",
  "sprint",
  "front",
  "rear",
  "balance",
  "spine",
  "shift",
  "mouth",
  "tongue",
  "yawn",
  "meow"
]);

/**
 * 根据最后显示的实际姿势判定是否需要先撤销接触，连续点击时也能识别尚未收起的道具。
 * @param from 上一次显示的关节值。
 * @param next 将接管动作的指令。
 * @returns 是否要让占用同一只爪子或口鼻的动作错开。
 */
function release(from: TFrame, next: TCatAction): boolean {
  if (from.food || from.feed) {
    return next !== "feed";
  }

  if (from.ball) {
    return next !== "pounce";
  }

  if (from.drag) {
    return next !== "carry" && next !== "struggle";
  }

  if (from.paw || from.scratch || (from.roll > 0 && from.roll < 1) || from.turn) {
    return true;
  }

  if (from.walk && [
    "lick",
    "wash",
    "scratch"
  ].includes(next)) {
    return true;
  }

  const occupied = from.walk || from.stretch || from.lie || from.sit || from.ParamLiftFR || from.ParamLiftFL;

  return Boolean(occupied && [
    "feed",
    "pounce",
    "carry",
    "struggle"
  ].includes(next));
}

/**
 * 起步跟随路线预备时间，离地姿态延长缓冲，球只淡出而不重新飞回起点。
 * @param p 新动作的关节参数。
 * @param from 被打断动作最后一次显示的参数。
 * @param next 将要进入的动作。
 * @param elapsed 从开始混合起的秒数。
 * @param routed 是否需要在桌面路线的起步时间内完成衔接。
 * @param cross 当前猫咪在此轮动作交接中的跨步控制器。
 * @returns 是否完成本轮衔接。
 */
export default function blend(p: TFrame, from: TFrame, next: TCatAction, elapsed: number, routed: boolean, cross: ReturnType<typeof crossStep>): boolean {
  if (!elapsed) {
    Object.assign(p, from);

    return false;
  }

  const moving = [
    "walk",
    "run",
    "trot",
    "stroll",
    "stalk"
  ].includes(next);

  const separate = release(from, next);

  const landing = (from.drag > .05 && !p.drag) || from.jump > 1;

  const pace = moving ? .26 : .38;

  const duration = moving && routed ? .165 : (landing || separate ? .4 : pace);

  if (elapsed >= duration) {
    return true;
  }

  const ratio = elapsed / duration;

  const weight = ease(ratio);

  // 前半程把爪子放下并撤去旧道具，后半程才交给新动作。头颈和呼吸始终连续。
  const exit = 1 - ease(ratio * 2);

  const enter = ease(ratio * 2 - 1);

  if (p.ball === 0) {
    p.ballX = from.ballX;
    p.ballY = from.ballY;
  }

  // 行进、翻身、转向和腾空已有独立的支点轨迹，只为原地换姿重新安排换脚。
  const grounded = !moving && next !== "start" && next !== "stop" && next !== "turn" && next !== "roll"
    && !from.walk && !from.turn && !from.drag && !p.drag && !from.jump && !from.roll;

  const target = grounded ? {
    ...p
  } : undefined;

  let start = from.roll;

  if (from.roll > .5 && p.roll === 0) {

    // 翻到腹部朝上之后继续翻正，避免动作被打断时高速倒放。
    start -= 1;
  }

  for (const key of Object.keys(p)) {
    const prior = key === "roll" ? start : from[key];

    const value = (key === "ballX" || key === "ballY") && !from.ball ? p[key] : prior;

    const base = (key === "lie" || key === "sit") && (value === 0 || p[key] === 0);

    p[key] = separate && (base || contact.has(key) || key.startsWith("Param"))
      ? value * exit + p[key] * enter
      : value + weight * (p[key] - value);
  }

  if (target) {
    changeSupport(p, from, target, ratio);
  }

  if (p.roll < 0) {
    p.roll += 1;
  }

  if (landing && !moving) {
    const load = Math.min(1, from.drag + from.jump / 12);

    const compress = load * pulse(ratio, .24, .58, .62, 1);

    p.bob += 7 * compress;
    p.headY += 3 * compress;
  }

  if (!separate && ((moving && !from.walk) || (!moving && from.walk))) {
    const settle = Math.abs(Number(moving) - from.walk) * Math.sin(Math.PI * weight) ** 2;

    p.bob += (moving ? 2.5 : 4.5) * settle;
    p.shift += (moving ? 3 : -2) * settle;
    p.ParamLiftFL += 8 * settle * weight;
    p.ParamLiftHR += 7 * settle * (1 - weight);
  }

  cross(p, from);

  return false;
}
