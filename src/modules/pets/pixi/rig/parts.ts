import body from "./body";
import head from "./head";
import type IPart from "./IPart";
import joint from "./joint";
import leg from "./leg";

const neutral = {
  ParamAngleX: 0,
  ParamAngleY: 0,
  ParamAngleZ: 0,
  ParamBlush: 0,
  ParamBob: 0,
  ParamBreath: 0,
  ParamEarL: 0,
  ParamEarR: 0,
  ParamEyeBallX: 0,
  ParamEyeBallY: 0,
  ParamEyeLOpen: 1,
  ParamEyeROpen: 1,
  ParamGrow: 0,
  ParamHeadScale: 1,
  ParamHeadX: 0,
  ParamHeadY: 0,
  ParamJump: 0,
  ParamPitch: 0,
  ParamReach: 0,
  ParamRest: 0,
  ParamRoll: 0,
  ParamRun: 0,
  ParamSmile: 0,
  ParamSpring: 0,
  ParamStretch: 0,
  ParamTail: 0,
  ParamTailLag: 0,
  ParamTailTip: 0,
  ParamBallX: 0,
  ParamBallY: 0,
  ParamFeed: 0,
  ParamPlay: 0
};

/**
 * 从中性姿态合成本帧的关节和局部变形，避免残留上个动作的偏移量。
 * @param dog 是否为狗。
 * @param motion 当前动作参数。
 * @param coat 外观控制的形状及斑纹。
 * @returns 通过图层名索引的部件。
 */
export default function parts(dog: boolean, motion: Record<string, number>, coat: Record<string, number>): Record<string, IPart> {
  const p = {
    ...neutral,
    ParamTongue: dog ? 0.49 : 0,
    ParamMouthOpenY: dog ? 0.56 : 0,
    ...motion,
    ...coat
  };

  const result: Record<string, IPart> = {};

  const root = joint(undefined, 0, p.ParamJump);

  body(result, p, dog, root);

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    leg(result, p, dog, root, id);
  }

  head(result, p, dog, root);

  return result;
}
