/** 让巡演在当前年龄的动作收尾后换场，停止或改选后丢弃已排队的计时回调。 */
import actions from "../actions";
import type TCatAction from "../TCatAction";
import profiles from "../stages/profiles";
import type IModelPreview from "../../../garden/preview/IModelPreview";

interface ITourStep {
  delay: number;
  advance: (current?: IModelPreview) => IModelPreview | undefined;
}

// 使用模型时钟的秒数，选在收爪、放下食物或落地之后，下一次循环开始之前。
const endings: Partial<Record<TCatAction, number>> = {
  breathe: 5.68,
  blink: 3,
  start: 4.34,
  turn: 4.12,
  stop: 2.26,
  sit: 2.81,
  rise: 2.46,
  stretch: 4,
  yawn: 3.72,
  meow: 3.7,
  pet: 4.96,
  nuzzle: 4.98,
  carry: 3.7,
  struggle: 3.64,
  lick: 3.91,
  wash: 3.91,
  scratch: 3.91,
  roll: 4,
  feed: 3.44,
  pounce: 4.82,
  cuddle: 4.92,
  pretend: 4
};

/**
 * 计算下一次换场，更新时只接受当前这一轮巡演的状态。
 * @param preview 启动计时的预览快照。
 * @returns 本阶段的演示毫秒数与可交给状态更新器的回调。
 */
export default function tourStep(preview: IModelPreview): ITourStep {
  const {
    stage, action
  } = preview;

  const seconds = endings[action] ?? 4.5;

  return {
    delay: Math.round(1000 * seconds / profiles[stage].tempo),

    /**
     * 手动点击、暂停巡演和退出预览后，旧计时器不得再改变当前动作。
     * @param current 提交更新时实际显示的预览。
     * @returns 轮到的动作，或者用户已经更新的预览。
     */
    advance(current?: IModelPreview): IModelPreview | undefined {
      if (current !== preview || !current.tour) {
        return current;
      }

      const index = (actions.indexOf(action) + 1) % actions.length;

      return {
        ...current,
        action: actions[index]
      };
    }
  };
}
