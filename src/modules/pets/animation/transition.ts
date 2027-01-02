/** 对关节做连续插值，切换不同道具时先松开旧道具。 */
import ease from "../utils/math/ease";

type TFrame = Record<string, number>;

/**
 * 混合相邻两个姿态，食物与玩具不能同时占用同一只爪子。
 * @param result 物种采样出的目标姿态，原地更新。
 * @param before 之前显示的最后一帧。
 * @param progress 切换进度，范围为零到一。
 * @returns {void} 无返回值。
 */
export default function transition(result: TFrame, before: TFrame, progress: number): void {
  const weight = ease(progress);

  const playing = result.ParamPlay;

  const exchange = (playing && before.ParamFeed) || (result.ParamFeed && before.ParamPlay);

  for (const key of Object.keys(before)) {
    result[key] ??= 0;
  }

  for (const key of Object.keys(result)) {

    // 道具退场只淡出，避免球滑向画面中央或风车、松果反向回旋。
    const prop = [
      "ParamBallX",
      "ParamBallY",
      "ParamTwirl",
      "ParamSteam",
      "ParamSpin"
    ].includes(key);

    const from = prop && !before.ParamPlay ? result[key] : before[key] ?? 0;

    const to = prop && !playing ? from : result[key];

    result[key] = exchange && (key === "ParamPlay" || key === "ParamFeed") ? from * (1 - ease(2 * progress)) + to * ease(2 * progress - 1) : from + (to - from) * weight;
  }
}
