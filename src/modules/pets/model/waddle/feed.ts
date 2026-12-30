import type TKind from "../TKind";
import ease from "../ease";

/**
 * 根据喙型分别控制贴水横扫取食、短促连啄和抛鱼承接。
 * @param kind 进食模板。
 * @param time 本轮喂食经过的秒数。
 * @param stage 生长阶段。
 * @returns 头颈、喙、衔食和眼睛参数。
 */
export default function feed(kind: TKind<"waddle">, time: number, stage: number): Record<string, number> {
  const growth = stage * 1.7;

  if (kind === "duck") {
    const t = time % 1.6;

    const sweep = Math.sin((t - .18) * Math.PI * 2 / 1.6);

    const lift = ease((t - .34) / .39) * ease((1.6 - t) / .35);

    const bite = ease((t - .2) / .09) * ease((.98 - t) / .25);

    const swallow = Math.max(0, 1 - ((t - 1.01) / .21) ** 2);

    const open = ease((lift - .09) * 2.7);

    return {
      ParamFeed: 1,
      ParamHeadScale: .93,
      ParamHeadX: 15 * sweep,
      ParamAngleX: .23 * sweep,
      ParamHeadY: 54 + growth - 54 * lift - 8 * swallow,
      ParamAngleY: 1 - 1.3 * lift,
      ParamAngleZ: 6 * sweep,
      ParamBite: bite,
      ParamEyeBallX: .47 * sweep,
      ParamEyeBallY: .76,
      ParamEyeLOpen: open,
      ParamEyeROpen: open,
      ParamMouthOpenY: .85 * (1 - lift) + .41 * bite,
      ParamWing: 15 - 6 * lift,
      ParamPlume: .62 * sweep
    };
  }

  if (kind === "chick") {
    const t = time % 1.76;

    const reach = (t + .18) % .36 - .18;

    const tap = t < 1.26 || t > 1.58 ? Math.abs(t > 1.58 ? t - 1.76 : reach) : .18;

    const peck = 1 - ease((tap - .036) / .135);

    const bite = ease(reach / .05) * ease((.17 - reach) / .075) * Number(t < 1.26);

    const up = ease((t - 1.2) / .18) * ease((1.65 - t) / .16);

    const open = ease((.78 - peck) * 3);

    return {
      ParamFeed: 1,
      ParamHeadScale: .93,
      ParamHeadX: 13 * Math.sin(t * Math.PI * 2 / 1.76),
      ParamHeadY: 13 + 39 * peck + growth - 15 * up,
      ParamAngleY: .4 + .56 * peck - .63 * up,
      ParamBite: bite,
      ParamEyeBallY: .84,
      ParamEyeLOpen: open,
      ParamEyeROpen: open,
      ParamMouthOpenY: .72 * peck + .31 * bite,
      ParamWing: 14 + 13 * peck,
      ParamPlume: .88 * peck
    };
  }

  const t = time % 2.4;

  const lift = ease((t - .09) / .42) * ease((2.4 - t) / .43);

  const arc = Math.max(0, 1 - ((t - .83) / .345) ** 2);

  const swallow = ease((t - 1.14) / .16) * ease((1.71 - t) / .28);

  const open = ease((lift - .12) * 2.4) * (1 - swallow);

  return {
    ParamFeed: 1,
    ParamHeadScale: .93,
    ParamHeadY: 64 + growth - 60 * lift + 10 * swallow,
    ParamAngleY: 1 - 1.22 * lift - .33 * arc,
    ParamBite: ease(t / .11) * ease((1.36 - t) / .18),
    ParamToss: arc,
    ParamEyeBallY: .81 - 1.79 * arc,
    ParamEyeLOpen: open,
    ParamEyeROpen: open,
    ParamMouthOpenY: (.84 - .53 * arc) * (1 - swallow),
    ParamWing: 8 + 32 * arc,
    ParamPitch: 3 * swallow
  };
}
