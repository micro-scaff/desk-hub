/** 将尾段和尾纹投影到逐渐展开的尾部曲线。 */
import type IPart from "../../rig/types/IPart";

/**
 * 从盘起的尾尖向尾根展开，沿曲线的法向量保持尾尖和尾纹的厚度。
 * @param p 身体展开程度、尾尖摆动和蜷卧参数。
 * @param spine 本帧脊线的投影方法。
 * @param size 成长阶段对应的躯干宽度比例。
 * @returns 尾部、尾尖颜色和高光共用的网格。
 */
export default function tail(p: Record<string, number>, spine: IPart["point"], size: number): IPart {
  const run = p.ParamRun;

  const rest = p.ParamRest;

  const tipX = 38 + 10 * p.ParamTail + 24 * rest;

  const tipY = 113 - 13 * p.ParamTail + 46 * rest;

  const tailPoint = (t: number): [number, number] => {
    const s = 1 - t;

    const x = s * s * tipX + 14 * s * t + 94 * t * t;

    const u = x + (12 + t * 77 - x) * run;

    const [
      sx,
      sy
    ] = spine(u, 0);

    return [
      sx,
      sy + (1 - run) * ((tipY - 194) * s * s - 18 * t * s)
    ];
  };

  return {
    columns: 24,
    rows: 5,
    point(x, y) {
      const t = x / 82;

      const width = .96 + (.83 * size - .96) * run;

      if (run === 1) {
        return spine(12 + 77 * t, y * width);
      }

      const [
        u,
        v
      ] = tailPoint(t);

      const [
        nextX,
        nextY
      ] = tailPoint(t + .005);

      const dx = nextX - u;

      const dy = nextY - v;

      const scale = y * width / Math.max(.01, Math.hypot(dx, dy));

      return [
        u - scale * dy,
        v + scale * dx
      ];
    }
  };
}
