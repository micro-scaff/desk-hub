import type buildBody from "./buildBody";

type TLimb = ReturnType<typeof buildBody>["arms"][number];

/**
 * 侧卧时肩髋随躯干侧转，上侧前爪收拢，下侧前爪垫在脸颊下。
 * @param arm 同侧前肢。
 * @param leg 同侧后肢。
 * @param side 左右肢的方向。
 * @param roll 带方向的侧卧程度。
 * @returns {void} 在基础姿势上调整关节。
 */
export default function curlLimbs(arm: TLimb, leg: TLimb, side: number, roll: number): void {
  const curl = Math.abs(roll);

  const lower = side * roll;

  const lift = 0.55 * curl * (1 - curl);

  const shoulder = arm.pivot;

  const hip = leg.pivot;

  shoulder.position.x = shoulder.position.x * (1 - curl) - 0.28 * roll;
  shoulder.position.y += 0.135 * curl - 0.366 * lower + lift;
  shoulder.position.z -= 0.21 * curl;
  shoulder.rotation.x -= 0.215 * curl;
  shoulder.rotation.y = 0.062 * roll + 0.21 * side * curl;
  arm.paw.rotation.x -= 0.42 * curl;

  hip.position.x = hip.position.x * (1 - curl) - 1.19 * roll;
  hip.position.y += 0.115 * curl - 0.32 * lower + lift;
  hip.position.z += 0.47 * curl;
  hip.rotation.x -= 1.05 * curl;
  leg.paw.rotation.x -= 0.43 * curl;
}
