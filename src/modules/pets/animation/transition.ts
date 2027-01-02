/** 混合模板物种的关节和道具，并在狗狗起坐时交替移交支撑。 */
import type IAvatarProps from "../contracts/IAvatarProps";
import catalog from "../species/catalog";
import ease from "../model/ease";

type TFrame = Record<string, number>;

const order = [
  "FR",
  "HL",
  "FL",
  "HR"
];

/**
 * 从坐姿到站姿分两次移交体重。停下时反向执行，优先让承重的爪子留在原地。
 * @param running 正在行进的四足参数。
 * @param progress 从坐姿到站姿的权重。
 * @returns 当前过渡的脚掌位置与弯曲参数。
 */
function turnFeet(running: TFrame, progress: number): TFrame {
  const anchor = order.find(id => {
    return running[`ParamLift${id}`] === 0;
  }) ?? "FR";

  const seated = anchor === "HL" ? "FR" : "HL";

  const feet: TFrame = {};

  for (const id of order) {
    const fraction = id === anchor ? progress * 2 : (id === seated ? 2 * progress - 1 : progress);

    const weight = ease(fraction);

    const rise = id === "HR" ? 21 : (id === "FL" ? 17 : 9);

    const height = running[`ParamLift${id}`];

    feet[`ParamPlant${id}`] = weight;
    feet[`ParamLift${id}`] = weight === 1 ? height : height * weight + (rise - .45 * height) * Math.sin(Math.PI * weight);

    for (const name of [
      "Step",
      "Tilt",
      "Pressure",
      "Flex"
    ]) {
      const key = `Param${name}${id}`;

      feet[key] = running[key] * weight;
    }
  }

  return feet;
}

/**
 * 混合两个动作的关节姿态，分开处理道具退场和狗狗起坐时的支撑切换。
 * @param result 本次要切换到的动作参数，会原地更新。
 * @param before 上一动作的最后一帧。
 * @param progress 过渡进度，范围为零到一。
 * @param kind 当前宠物种类。
 * @returns {void} 无返回值。
 */
export default function transition(result: TFrame, before: TFrame, progress: number, kind: IAvatarProps["kind"]): void {
  const weight = ease(progress);

  const change = result.ParamRun + result.ParamStretch - before.ParamRun - before.ParamStretch;

  const turning = Math.sin(Math.PI * weight) * Math.abs(change);

  const playing = result.ParamPlay;

  const companion = catalog[kind].skeleton === "companion";

  const rising = result.ParamRun === 1;

  const turn = companion && Math.abs(result.ParamRun - before.ParamRun) === 1
    && !(before.ParamStretch || result.ParamStretch || before.ParamPlay || playing
      || before.ParamFeed || result.ParamFeed || before.ParamRest || result.ParamRest);

  const feet = turn ? turnFeet(rising ? result : before, rising ? progress : 1 - progress) : undefined;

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

  if (feet) {
    Object.assign(result, feet);

    return;
  }

  // 玩耍、进食和伸展的落脚位置不同，沿用动作自身的抬爪高度。
  if (turning > 0 && companion) {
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
