/** 根据脚掌目标位置求解腿部弯曲形状。 */
interface ICurve {
  height: number;
  bend: (t: number) => number;
}

/**
 * 由固定的足端反推肩髋高度和关节弯曲。肩髋在躯干内小幅移动，其余长度由屈肘或折膝吸收。
 * @param fore 是否为前肢。
 * @param span 侧面站立时的腿长。
 * @param reach 足端相对肩髋的水平位移。
 * @param drop 足端相对肩髋的垂直位移。
 * @param walk 地面步态的混合权重。
 * @param short 短腿的腕踝藏在足掌内，用圆弧过渡到掌根。
 * @param flex 长腿屈腕或收跗的程度，决定关节之间如何分配弯曲量。
 * @returns 修正后的垂直距离和沿腿部中心线的横向偏移。
 */
export default function legCurve(fore: boolean, span: number, reach: number, drop: number, walk: number, short = false, flex?: number): ICurve {

  // 只在接近伸直或折得过紧时调整肩髋，避免影响伸爪、捧食和滑翔。
  const distance = Math.max(.79 * span, Math.min(.98 * span, Math.hypot(reach, drop)));

  const adjust = Math.sqrt(Math.max(0, distance * distance - reach * reach)) - drop;

  const height = drop + walk * Math.max(-.16 * span, Math.min(.16 * span, adjust));

  const fold = Math.sqrt(Math.max(0, span * span - reach * reach - height * height));

  if (flex !== undefined) {

    // 前肘在后、膝在前。回收时将弯曲从肘膝转移到腕踝，两个波形按弧长加权。
    const angle = fore ? .46 + 1.07 * flex : 1.17 + .46 * flex;

    const depth = walk * (fore ? -.46 : .46) * fold;

    const upper = depth * Math.cos(angle);

    const lower = depth * .5 * Math.sin(angle);

    return {
      height,
      bend: t => {
        return upper * Math.sin(Math.PI * t) + lower * Math.sin(2 * Math.PI * t);
      }
    };
  }

  const knee = fore ? -.038 * span - .47 * fold : .063 * span + .18 * fold;

  const ankle = fore ? -.12 * fold : .017 * span + .17 * fold;

  return {
    height,
    bend(t) {
      if (short) {
        return (fore ? -.46 : .46) * fold * Math.sin(Math.PI * t) * walk;
      }

      // 前肘向后收，后膝向前推，腕或跗关节反向弯曲，两个端点保持不动。
      return walk * (knee * Math.sin(Math.PI * t) * (1 - t) + ankle * Math.sin(2 * Math.PI * t));
    }
  };
}
