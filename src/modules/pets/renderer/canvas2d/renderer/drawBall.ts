/** 绘制玩耍时随前爪移动和弹跳的软球。 */
import type Painter from "./Painter";

/**
 * 绘制被前爪拨起的条纹软球。球先飞出，触地压扁后弹回爪边。
 * @param p 当前角色的绘制器。
 * @param phase 从碰到前爪开始计算的一轮抛接进度。
 * @returns {void} 在角色前方绘制小球和地面阴影。
 */
export default function drawBall(p: Painter, phase: number): void {
  const {
    ctx
  } = p;

  const contact = 0.55;

  const outbound = phase < contact;

  const t = outbound ? phase / contact : (phase - contact) / (1 - contact);

  const x = 215 + 19 * Math.sin(Math.PI * phase);

  const flight = 29 * (outbound ? 1 - t : t) + 520 * (outbound ? contact : 1 - contact) ** 2 * t * (1 - t);

  const squash = Math.max(0, 1 - flight / 8);

  ctx.save();
  ctx.translate(x, 241);
  ctx.save();
  ctx.globalAlpha *= 1 - flight / 72;
  p.glow(0, 0, 22 - 0.1 * flight, 5, "#632d278a");
  ctx.restore();
  ctx.translate(0, -flight);
  ctx.scale(1 + 0.1 * squash, 1 - 0.16 * squash);
  ctx.translate(0, -16);
  const ball = "M-16 0a16 16 0 1 0 32 0a16 16 0 1 0 -32 0";

  p.paint(ball, p.wash(-8, -15, 7, 15, "#9df4df", "#4ac2c3", "#31849d"), 2.2, "#754736");
  p.clip(ball, () => {
    ctx.save();
    ctx.rotate(phase * Math.PI * 2);
    p.paint("M-17 -11 Q-1 3 17 -8 L17 4 Q1 15 -17 0Z", "#fff0bc");
    p.paint("M-17 -8 Q-1 6 17 -5 L17 1 Q1 12 -17 -3Z", "#f97963");
    ctx.restore();
    p.glow(-6, -9, 15, 11, "#fffef4bc");
    p.paint("M-17 1 Q-3 19 13 4 L18 -4 V18 H-17Z", "#51245633");
    p.oval(-6, -9, 3.6, 2.1, "#fffef1");
    p.oval(-10, -5, 1.2, 1.2, "#fffcdf");
  });
  ctx.restore();
}
