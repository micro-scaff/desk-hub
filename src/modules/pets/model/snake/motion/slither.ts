/** 计算从盘身到爬行的脊线和头颈轨迹。 */
import type IPart from "../../rig/types/IPart";

// 桌面路线每前进容器宽度的六成走完一个周期，投影到 256 的模型坐标。
const k = 2 * Math.PI / (256 * .6);

// 给完整头部和探出的蛇信留出空间，爬行时只降低头颈，不缩小头骨。
const head = 170;

const neck = 59;

const lift = 55;

interface ISpine {
  head: number;
  point: IPart["point"];
}

/**
 * 从盘身弧线展开为贴地爬行的脊线。横坐标朝向头部，相位增加时弯曲从头传到尾。
 * @param p 路线相位的正余弦及动作混合权重。
 * @returns 头部目标和按脊线位置、截面偏移量求画面坐标的方法。
 */
export default function slither(p: Record<string, number>): ISpine {
  const run = p.ParamRun;

  const sin = p.ParamWaveSin ?? 0;

  const cos = p.ParamWaveCos ?? 0;

  const point: IPart["point"] = (x, offset) => {
    const arch = 211 - 13 * ((x - 118) / 84) ** 2;

    if (!run) {
      return [
        x,
        arch + offset
      ];
    }

    // 近头端逐渐收窄摆幅，头部只跟随波形轻扫地面。
    const t = Math.max(0, Math.min(1, 1 + (x - head) / neck));

    const reach = t * t * (3 - 2 * t);

    const radius = 19 - 11 * reach;

    const phase = (x - head) * k;

    // 行波斜率最大处缩短水平间距，波峰处放宽，避免鳞片沿身体反复拉伸。
    const a = Math.cos(phase);

    const b = Math.sin(phase);

    const shift = -2.9 * (1 - reach) * (sin * a + cos * b) * (cos * a - sin * b);

    const c = Math.cos(phase + k * shift);

    const s = Math.sin(phase + k * shift);

    const wave = sin * c + cos * s;

    const height = arch * (1 - run) + (201 - lift * reach) * run + radius * wave;

    // 按脊线法向量展开腹鳞和侧缘，急弯时的身体粗细保持不变。
    const slope = radius * k * (cos * c - sin * s) - 6 * t * (1 - t) * (lift * run + 11 * wave) / neck;

    const normal = offset / Math.sqrt(1 + slope * slope);

    return [
      x + shift - normal * slope,
      height + normal
    ];
  };

  return {
    head,
    point
  };
}
