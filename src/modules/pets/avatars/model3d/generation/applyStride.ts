import type poseFrame from "../../../utils/poseFrame";
import type buildBody from "./buildBody";

/**
 * 用脚掌的落点反算肩髋的摆角与肢长，使支撑脚等速向后、摆动脚提起后向前。
 * @param limb 肩髋、腿部及独立脚掌。
 * @param side 左右侧的方向系数。
 * @param front 是否为前肢。
 * @param motion 带步相的动作权重。
 * @param bounce 躯干起伏的权重。
 * @returns {void} 就地调整关节。
 */
export default function applyStride(
    limb: ReturnType<typeof buildBody>["arms"][number], side: number, front: boolean,
    motion: ReturnType<typeof poseFrame>, bounce: number
): void {
  const {
    run, stride, swing, stretch, rest
  } = motion;

  const {
    pivot, shaft, paw
  } = limb;

  const pair = front ? side : -side;

  const forward = pair * swing > 0;

  // 对角两脚步相相同，支撑半周期匀速，回摆初末沿用着地速度。
  const phase = pair * Math.atan2(stride, Math.abs(swing)) * 2 / Math.PI;

  const progress = forward ? phase * (2 - phase ** 2) : phase;

  const lift = forward ? bounce : 0;

  const origin = front ? 0.755 : -0.845;

  const shoulder = origin + 0.094 * progress;

  const height = (front ? 1.22 : 1.155) + 0.056 * bounce;

  // 正交视宽 4.56，每周期行进 0.6 个画布宽，补偿侧身时的投影缩短。
  const step = 4.56 * 0.6 / (4 * Math.sin(1.39));

  const reach = (front ? 0.988 : -0.98) + step * progress - shoulder;

  const drop = height - 0.213 - 0.304 * lift;

  const offset = front ? 0.326 : 0.188;

  const extension = Math.sqrt(drop ** 2 + reach ** 2 - offset ** 2);

  const rotation = Math.atan2(offset, extension) - Math.atan2(reach, drop);

  const length = front ? 1.039 : 0.536;

  const x = front ? 0.467 : 0.654;

  const y = front ? 1.27 : 0.789;

  const z = front ? 0.635 : -0.24;

  pivot.position.set(
      side * (x + ((front ? 0.583 : 0.427) - x) * run),
      y + (height - y) * run - (front ? 0.585 * rest + 0.72 * stretch : 0),
      z + (shoulder - z) * run - (front ? 0.092 * rest + 0.112 * stretch : 0)
  );
  pivot.rotation.x = rotation * run - (front ? 1.15 * stretch + 0.93 * rest : 0);
  shaft.scale.set(
      1 - (front ? 0.082 : 0.21) * run,
      1 + (extension / length * (front ? 0.937 : 0.69) - 1) * run,
      1 - (front ? 0.043 : 0.205) * run
  );

  // 向后收前肘、向前提后膝，弯曲量在提脚时增加，保持两端贴紧关节。
  limb.flexion.value = (front ? -0.309 : 0.128) * ((1 - 0.65 * progress ** 2) * run + 0.59 * lift);
  paw.position.z = front ? offset : 0.296 + (offset - 0.296) * run;
  paw.position.y = -length - (extension - length) * run;
  paw.rotation.x = -rotation * run + 0.19 * lift;
  paw.scale.set(1 - 0.101 * run, 1 - (front ? 0.09 : 0.16) * run, 1 - 0.227 * run);

  if (run > 0 && run < 1) {

    // 趴卧起身时腿部沿圆弧转动，按脚掌在垂直方向的投影半径修正过渡帧。
    const angle = pivot.rotation.x;

    const tilt = angle + paw.rotation.x;

    const center = pivot.position.y + paw.position.y * Math.cos(angle) - paw.position.z * Math.sin(angle);

    const pad = (front ? 1.03 : 1.115) * Math.hypot(0.184 * paw.scale.y * Math.cos(tilt), 0.317 * paw.scale.z * Math.sin(tilt));

    pivot.position.y += Math.max(0, 0.04 + pad - center);
  }
}
