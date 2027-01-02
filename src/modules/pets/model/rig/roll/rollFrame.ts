/** 在完整一周中选择相邻视角，按实际转角校正轮廓、重心轨迹和地面接触。 */
import type IPart from "../types/IPart";
import type IRoll from "../types/IRoll";
import type IRollView from "../types/IRollView";
import rollBeat from "./rollBeat";
import rollContour from "./rollContour";
import rollJoints from "./rollJoints";

const rad = Math.PI / 180;

/**
 * 把眼睛相对重心的方向作为头部朝向，校正画师在各视角下的俯仰差异。
 * @param view 当前分镜及其可见的虹膜。
 * @returns 头部在局部坐标中的方向，单位为弧度。
 */
function bearing(view: IRollView): number | undefined {
  const eye = view.material?.eyes?.[0];

  if (eye) {
    const {
      center, box
    } = view;

    return Math.atan2((eye[1] - center[1]) * box[3], (eye[0] - center[0]) * box[2]);
  }

  return undefined;
}

/**
 * 求解一次连续的收身、过顶、翻背、落脚和回弹，不让两个主体同时出现。
 * @param roll 本物种独立的动作曲线。
 * @param views 本阶段的分镜，按朝向顺序排布。
 * @param stage 幼年、成长和成年阶段。
 * @param input 真实时间、交接蓄力和蓬松度等参数。
 * @returns 当前所选原画及其接地后的顶点投影。
 */
export default function rollFrame(roll: IRoll, views: IRollView[], stage: number, input: Record<string, number>): IPart {
  const beats = rollBeat(roll, stage, input.ParamRollTime ?? 0);

  const [
    , angle,
    lean,
    press
  ] = beats;

  const angles = roll.angles[stage] ?? roll.angles[0];

  let i = 0;

  while (i + 1 < angles.length && angle >= angles[i + 1]) {
    i++;
  }

  const j = (i + 1) % views.length;

  const span = (j === 0 ? 360 : angles[j]) - angles[i];

  const t = (angle - angles[i]) / span;

  const late = t >= .5;

  const view = views[late ? j : i];

  const neighbor = views[late ? i : j];

  const start = bearing(views[i]);

  const end = bearing(views[j]);

  const drift = start === undefined || end === undefined ? 0 : end - start - span * rad;

  const error = Math.atan2(Math.sin(drift), Math.cos(drift));

  const difference = span * rad + error;

  const turn = difference * (late ? t - 1 : t);

  const morph = rollContour(view, neighbor, late ? -difference : difference, late ? 1 - t : t);

  const joints = rollJoints(view, roll.flex, beats, stage);

  const {
    center, box
  } = view;

  const cx = box[0] + box[2] * center[0];

  const cy = box[1] + box[3] * center[1];

  const c = Math.cos(turn);

  const s = Math.sin(turn);

  const squeeze = press * (1.1 - stage * .1) + .045 * (input.ParamActionLoad ?? 0);

  const wide = 1 + .42 * squeeze + .022 * (input.ParamVolume ?? 0);

  /**
   * 头尾跟随在局部骨架中先求解，之后再围绕运动中的重心投影。
   * @param x 原画横坐标。
   * @param y 原画纵坐标。
   * @returns 相对重心的横纵坐标。
   */
  function project(x: number, y: number): [number, number] {
    const [
      a,
      b
    ] = joints(x - cx, y - cy);

    const scale = morph(a, b);

    return [
      (a * c - b * s) * scale * wide,
      (a * s + b * c) * scale * (1 - squeeze)
    ];
  }

  let low = 0;

  let high = 0;

  let left = 0;

  let right = 0;

  for (const p of view.hull) {
    const [
      x,
      y
    ] = project(box[0] + p[0] * box[2], box[1] + p[1] * box[3]);

    low = Math.max(low, y);
    high = Math.min(high, y);
    left = Math.min(left, x);
    right = Math.max(right, x);
  }

  // 背部、臀部、爪尖轮流接地。横向移动保留换向和抗锯齿的边距。
  const fit = Math.min(1, 214 / (low - high), 230 / (right - left));

  const x0 = Math.max(12 - left * fit, Math.min(244 - right * fit, 128 + lean));

  return {
    view,
    angle,
    alpha: 1,
    point(x, y) {
      const [
        u,
        v
      ] = project(x, y);

      return [
        x0 + u * fit,
        231 + (v - low) * fit
      ];
    }
  };
}
