/** 小蛇玩耍时的道具接触和重心变化。 */
import ease from "../../../utils/math/ease";

/**
 * 蛇信触到叶片后风车开始转动。
 * @param time 本轮动作经过的秒数。
 * @returns 动作和道具的关节值。
 */
export default function play(time: number): Record<string, number> {

  const t = time % 2;

  const reach = ease(t / .47) * ease((1.06 - t) / .37);

  const spin = ease((t - .49) / 1.49);

  return {
    ParamPlay: 1,
    ParamHeadScale: .91,
    ParamHeadX: -24 + 17 * reach,
    ParamHeadY: -3 + 22 * reach,
    ParamAngleX: .78,
    ParamAngleZ: -9 * reach,
    ParamEyeBallX: .92,
    ParamEyeBallY: .74 - .24 * reach,
    ParamTongue: ease((t - .21) / .27) * ease((.84 - t) / .24),
    ParamSpin: 720 * (1 - (1 - spin) ** 3)
  };
}
