import type IPart from "../rig/IPart";
import joint from "../rig/joint";
import type TKind from "../TKind";

/**
 * 根据叼取位置、轮子转角、跃起方位和沙浴节拍安放玩具。
 * @param kind 小宠物种。
 * @param p 当前姿态参数。
 * @param result 当前图层。
 * @param muzzle 兔子口鼻关节。
 * @returns {void} 无返回值。
 */
export default function playParts(kind: TKind<"small">, p: Record<string, number>, result: Record<string, IPart>, muzzle: IPart["point"]): void {
  const alpha = p.ParamPlay;

  if (kind === "hamster") {
    result.Wheel = {
      point: joint(undefined, 128, 120, p.ParamBallX),
      alpha
    };
    result.Stand = {
      point: joint(undefined, 128, 120),
      alpha
    };

    return;
  }

  if (kind === "rabbit") {
    const [
      x,
      y
    ] = muzzle(0, 20);

    const center = x + (214 - x) * p.ParamBallX;

    // 叼圈途中趴下时，圈沿先落地，避免跟随口鼻一起沉到画幅外。
    const height = Math.min(214, y + 21 - p.ParamBallY);

    result.WillowRing = {
      point: joint(undefined, center, height, 360 * (p.ParamTwirl ?? 0)),
      alpha
    };
    result.RingShadow = {
      point: joint(undefined, center, 240, 0, .91 - .004 * p.ParamBallY),
      alpha: alpha * (.79 - .007 * p.ParamBallY)
    };

    return;
  }

  if (kind === "guinea-pig") {
    const across = p.ParamAcross ?? 0;

    const wind = across * .12;

    result.Daisy = {
      columns: 4,
      rows: 7,
      point(x, y) {
        return [
          128 - .86 * across + x + wind * ((34 - y) / 50) ** 2,
          204 + y
        ];
      },
      alpha
    };

    return;
  }

  result.Basin = {
    point: joint(undefined, 128, 205),
    alpha
  };
  result.SandBath = result.Basin;

  for (let i = 0; i < 6; i++) {
    const phase = (p.ParamBallX + i * .17) % 1;

    const s = i % 2 === 0 ? -1 : 1;

    const lift = 4 * phase * (1 - phase);

    result[`Dust${i}`] = {
      point: joint(undefined, 128 + s * (62 + 41 * phase), 201 - lift * (29 + 8 * (i % 3)), s * 194 * phase, .57 + .43 * lift),
      alpha: alpha * lift
    };
  }
}
