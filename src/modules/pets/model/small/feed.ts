import type TKind from "../TKind";

/**
 * 胡萝卜由门牙连续刨啃，仓鼠把籽仁偏向一边颊囊，豚鼠横向撕叶，龙猫用前爪理草。
 * @param kind 实际小宠物种。
 * @param time 本轮进食秒数。
 * @param nod 进食节律里的点头幅度，用于判断吞咽时机。
 * @returns 食物、头部和咀嚼姿态。
 */
export default function feed(kind: TKind<"small">, time: number, nod: number): Record<string, number> {
  const swallow = 1 - Math.min(1, Math.max(0, (nod - .57) / .21));

  const open = Math.min(1, 1.45 * (1 - swallow));

  const cycle = time % 3.2;

  const angle = cycle * 2 * Math.PI;

  const snack = 1 - swallow;

  const turn = Math.sin(angle / 1.6) * snack;

  const common = {
    ParamFeed: 1,
    ParamEyeBallY: .68,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamLowerFood: 18 * swallow,
    ParamSmile: .43
  };

  if (kind === "hamster") {
    const bite = (.5 - .5 * Math.cos(angle * 4.3)) * snack;

    const store = Math.sin(angle / 3.2) * snack;

    return {
      ...common,
      ParamHeadY: 7 + 2 * bite - 12 * swallow,
      ParamAngleX: .34 * store,
      ParamAngleY: .5 - .7 * swallow,
      ParamAngleZ: 4 * store,
      ParamCheek: .12 * store,
      ParamMouthOpenY: .59 * bite,
      ParamChew: bite,
      ParamPuff: .68 * snack + .29 * bite,
      ParamFoodTilt: 12 * store,
      ParamEarL: .33 * bite,
      ParamEarR: .32 * swallow
    };
  }

  if (kind === "guinea-pig") {
    const bite = (.5 - .5 * Math.cos(angle * 1.65)) * snack;

    const tug = Math.sin(angle * 1.65) * snack;

    return {
      ...common,
      ParamHeadY: 13 - 6 * bite - 17 * swallow,
      ParamHeadX: 5 * tug,
      ParamAngleY: .56 - .72 * swallow,
      ParamAngleZ: -5 * tug,
      ParamMouthOpenY: .77 * bite,
      ParamChew: bite,
      ParamJaw: 3 * tug,
      ParamPuff: .49 * bite,
      ParamFoodTilt: 18 * tug,
      ParamEarL: .43 * tug,
      ParamEarR: -.48 * tug
    };
  }

  if (kind === "chinchilla") {
    const bite = (.5 - .5 * Math.cos(angle * 2.25)) * snack;

    return {
      ...common,
      ParamHeadY: 10 + 4 * turn - 12 * swallow,
      ParamAngleY: .32 - .47 * swallow,
      ParamAngleX: -.26 * turn,
      ParamAngleZ: 6 * turn,
      ParamMouthOpenY: .8 * bite,
      ParamChew: bite,
      ParamPuff: .31 * bite,
      ParamFoodTilt: -18 * turn,
      ParamSort: 6 * Math.sin(angle * 2.25) * snack,
      ParamEarL: .22 * turn,
      ParamEarR: .39 * swallow
    };
  }

  const bite = (.5 - .5 * Math.cos(angle * 3.1)) * snack;

  return {
    ...common,
    ParamHeadY: 8 + 5 * bite - 12 * swallow,
    ParamAngleY: .45 - .66 * swallow,
    ParamMouthOpenY: .83 * bite,
    ParamChew: bite,
    ParamPuff: .26 * snack + .28 * bite,
    ParamFoodTilt: -5 + 4 * bite,
    ParamEarL: .21 * bite,
    ParamEarR: .14 * bite + .22 * swallow
  };
}
