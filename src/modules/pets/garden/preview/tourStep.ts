/** 按物种的动作节拍安排巡演，暂停、手动改选和退出后废弃上一次计时。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import actions from "../../animation/actions";
import catTour from "../../model/cat/preview/tourStep";
import type IModelPreview from "./IModelPreview";
import profiles from "./profiles";

/**
 * 让完整的步态、玩耍和休息动作在交接前有时间收尾。
 * @param kind 当前宠物。
 * @param preview 计时开始时的预览状态。
 * @returns 当前阶段的展示毫秒数和切换动作的更新函数。
 */
export default function tourStep(kind: IAvatarProps["kind"], preview: IModelPreview): ReturnType<typeof catTour> {
  if (kind === "cat") {
    return catTour(preview);
  }

  const {
    action, stage
  } = preview;

  const profile = profiles[kind];

  const seconds = action === "pounce" ? profile.playSeconds : (action === "blink" || action === "stop" ? 2.4 : 4);

  return {
    delay: Math.round(1000 * seconds / profile.rates[stage]),

    /**
     * 只推进本次巡演，防止较晚触发的回调覆盖用户的选择。
     * @param current 回调实际执行时的状态。
     * @returns 未变化的状态或下一项动作。
     */
    advance(current) {
      if (current !== preview || !current.tour) {
        return current;
      }

      return {
        ...current,
        action: actions[(actions.indexOf(action) + 1) % actions.length]
      };
    }
  };
}
