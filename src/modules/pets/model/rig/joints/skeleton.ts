/** 合成每种动物自行解算的关节运动，不在绘制层推进动作或步相。 */
import type IPart from "../types/IPart";
import type ISkin from "../types/ISkin";
import joint from "./joint";
import segment from "./segment";

/**
 * 躯干、颈部、颅骨与四肢以同一参考系连接。压低躯干时头骨不随胸腔压扁。
 * @param skin 该阶段的原画坐标。
 * @param pose 物种的独立骨骼控制值。
 * @returns 各关节对原画采样点的投影。
 */
export default function skeleton(skin: ISkin, pose: Record<string, number[]>): Record<string, IPart["point"]> {
  const [
    x0,
    y0
  ] = skin.body;

  const [
    dx = 0,
    dy = 0,
    turn = 0,
    sx = 1,
    sy = 1
  ] = pose.body;

  const [
    hx = 0,
    hy = 0,
    angle = 0
  ] = pose.head;

  const [
    nx,
    ny
  ] = skin.head;

  const trunk = joint(undefined, x0 + dx, y0 + dy, turn);

  const [
    phase = 0,
    height = 0,
    wavelength = 100,
    swing = 0
  ] = pose.wave ?? [];

  const body: IPart["point"] = (x, y) => {
    const [
      a,
      b
    ] = trunk((x - x0) * sx, (y - y0) * sy);

    if (!height && !swing) {
      return [
        a,
        b
      ];
    }

    const beat = phase + 2 * Math.PI * (x - x0) / wavelength;

    return [
      a + swing * Math.cos(beat),
      b + height * Math.sin(beat)
    ];
  };

  const [
    cx,
    cy
  ] = body(nx, ny);

  const skull = joint(undefined, cx + hx, cy + hy, turn + angle);

  const head: IPart["point"] = (x, y) => {
    return skull(x - nx, y - ny);
  };

  const result: Record<string, IPart["point"]> = {
    body,
    head
  };

  for (const [
    name,
    bone
  ] of Object.entries(skin.bones)) {
    const parent = (/^(?:Ear|Tongue)/u).test(name) ? head : body;

    result[name] = segment(parent, bone, pose[name], (/^(?:Foot|[FH][LR])/u).test(name));
  }

  return result;
}
