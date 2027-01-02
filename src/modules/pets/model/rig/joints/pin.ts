/** 将末端的目标位移反解为骨链局部偏移，抵消上一级躯干的变形。 */
import joint from "./joint";

/**
 * 先在非等比缩放的躯干上定位根关节，再绕根关节旋转末端。
 * @param bone 原画坐标下的根、末端坐标，后续多边形数据不参与计算。
 * @param center 躯干的原画中心。
 * @param body 躯干位移、顺时针角度与横纵缩放。
 * @param scale 从原画标注到逻辑画布的比例。
 * @param target 相对未变形原画末端的目标位移，可附带局部角度、中段弯曲量与足底角度。
 * @returns 保留局部角度、弯曲量和足底角度的末端修正值，长度均使用逻辑像素。
 */
export default function pin(
    bone: readonly number[],
    center: readonly number[],
    body: readonly number[],
    scale: number,
    target: readonly number[]
): number[] {
  const [
    rootX,
    rootY,
    tipX,
    tipY
  ] = bone;

  const [
    cx,
    cy
  ] = center;

  const [
    dx = 0,
    dy = 0,
    turn = 0,
    sx = 1,
    sy = 1
  ] = body;

  const [
    x = 0,
    y = 0,
    angle = 0,
    bend = 0,
    foot = 0
  ] = target;

  const project = joint(undefined, dx, dy, turn);

  const [
    u,
    v
  ] = project((rootX - cx) * scale * sx, (rootY - cy) * scale * sy);

  const rotate = joint(undefined, u, v, turn + angle);

  const [
    px,
    py
  ] = rotate((tipX - rootX) * scale * sx, (tipY - rootY) * scale * sy);

  return [
    (tipX - cx) * scale + x - px,
    (tipY - cy) * scale + y - py,
    angle,
    bend,
    foot
  ];
}
