/** 猫科的步序。每组落地相位以右后足为周期原点，近侧为右。 */
import profiles from "../stages/profiles";

const beats = {
  walk: {
    period: 1.37,
    span: .93,
    stance: .596,
    offset: .205,
    lift: 16
  },
  stroll: {
    period: .96,
    span: 1,
    stance: .56,
    offset: .229,
    lift: 19
  },
  stalk: {
    period: 1.68,
    span: .86,
    stance: .659,
    offset: .177,
    lift: 10
  },
  trot: {
    period: .63,
    span: 1.06,
    stance: .453,
    offset: .5,
    lift: 24
  },
  run: {
    period: .47,
    span: 1.32,
    stance: .235,
    offset: .49,
    lift: 31
  }
};

interface IRhythm {
  timing: typeof beats[keyof typeof beats];
  stride: number;
  cycle: number;
  landing: Record<string, number>;
}

/**
 * 在真实路线中用位移驱动足端。预览按每周期的秒数驱动。
 * @param action 行进方式。
 * @param stage 当前体型。
 * @param time 动作的有效秒数。
 * @param phase 路线每前进画幅的六成增加一周，单位为弧度。
 * @returns 美术空间步幅、完整周期数和四足着地时刻。
 */
export default function rhythm(action: keyof typeof beats, stage: number, time: number, phase?: number): IRhythm {
  const timing = beats[action];

  const span = profiles[stage].stride * timing.span;

  const cycle = phase === undefined ? time / timing.period : phase / (Math.PI * 2 * span);

  const lead = action === "run" ? .118 : .5;

  return {
    timing,
    cycle,
    stride: 256 * .6 * span,
    landing: {
      HR: 0,
      HL: lead,
      FR: timing.offset,
      FL: timing.offset + lead
    }
  };
}
