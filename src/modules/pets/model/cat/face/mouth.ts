/** 从原画的鼻下沟出发，按嘴角和下颌位置驱动上唇、口腔、犬齿、舌尖和胡须垫。 */
import type IPart from "../../rig/types/IPart";
import type skeleton from "../rig/skeleton";
import features from "./features";

/**
 * 以鼻尖为固定端，叫声时收拢两颊，哈欠时下颌后旋，舔爪时舌尖向前伸。
 * @param out 部件表。
 * @param rig 头部姿态及表情参数。
 * @returns {void} 无返回值。
 */
export default function mouth(out:Record<string, IPart>, rig:ReturnType<typeof skeleton>):void {
  const {
    p, stage
  } = rig;

  const [
    cx,
    cy,
    angle,
    scale
  ] = features[stage].jaw;

  const cos = Math.cos(angle) * scale;

  const sin = Math.sin(angle) * scale;

  const jaw = Math.max(p.mouth, .24 * p.tongue);

  const drop = jaw * (5.1 + 1.46 * p.yawn - 1.32 * p.meow);

  const radius = 3.05 + .45 * p.yawn - .76 * p.meow;

  const lap = p.tongue * (1 - p.yawn) * (1 - p.meow);

  const project = out.face.point;

  const muzzle:IPart["point"] = (x, y) => {
    return project(cx + cos * x - sin * y, cy + sin * x + cos * y);
  };

  /**
   * 上唇中央浅凹，嘴角轻提，张嘴时肌肉向两侧移动。
   * @param t 横向归一化位置，中央为零。
   * @returns 唇缘高度。
   */
  function seam(t:number):number {
    return (.85 + .54 * jaw) * Math.sin(Math.PI * .58 * Math.abs(t)) - .36 * jaw - .28 * p.blush * t * t;
  }

  out.chin = {
    columns: 5,
    rows: 4,
    point(x, y) {
      const shift = drop * .59 - p.swallow * .49;

      const width = 1 + jaw * .17;

      return muzzle((x - cx) * width + 1.54, (y - cy - 5.6) * 1.14 + shift + 4.92);
    }
  };
  out.mouth = {
    alpha: Math.min(1, 10 * jaw),
    columns: 14,
    rows: 4,
    point(u, v) {
      const t = 2 * u - 1;

      const arc = Math.max(0, 1 - t * t) ** .76;

      const y = seam(t) * (1 - v) + v * (seam(1) + (drop - .85 * jaw) * arc);

      return muzzle(t * radius * (1 - v * jaw * .11) - v * jaw * 1.24 * arc, y);
    }
  };
  out.canines = {
    alpha: Math.min(1, Math.max(0, (drop - 4) * .6)) * p.yawn,
    point(u, v) {
      return muzzle((u - .5) * radius * 1.57, .39 + v * 1.65);
    }
  };
  out.tongue = {
    alpha: Math.min(1, p.tongue * 6),
    columns: 6,
    rows: 5,
    point(u, v) {
      const curl = Math.sin(Math.PI * v) * lap;

      const reach = 4.55 * lap;

      const length = drop * .42 + reach + .34 * p.tongue;

      const x = (u - .5) * radius * (1.07 + .18 * lap) + curl * .78 - .89 * p.yawn;

      return muzzle(x, .53 + drop * .4 + length * v - .52 * curl);
    }
  };
  out.muzzle = {
    columns: 12,
    rows: 4,
    alpha: .83,
    point(u, v) {
      const t = 2 * u - 1;

      return muzzle(t * (5.6 + .32 * jaw), (v - .7) * 4.48 + seam(t) - .26);
    }
  };
  out.lip = {
    alpha: .79,
    columns: 14,
    rows: 2,
    point(u, v) {
      const t = 2 * u - 1;

      return muzzle(t * (radius + .67), seam(t) + (v - .5) * 1.45);
    }
  };

  for (const i of [
    0,
    1
  ]) {
    const side = i === 0 ? -1 : 1;

    out[`whisker${i}`] = {
      columns: 6,
      alpha: i ? .55 : .78,
      point(u, v) {
        const x = side * (3.3 + (i ? 11.3 : 17.2) * u + .24 * jaw);

        const y = -1.68 + 7.8 * v + u * (.69 * p.breath + 1.15 * jaw + side * 3.51) - .47 * p.swallow;

        return muzzle(x, y);
      }
    };
  }
}
