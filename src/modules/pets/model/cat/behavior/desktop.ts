/** 将桌面互动的语义与临时年龄同步映射到奶糖模型。 */
import bridge from "../../../ipc/bridge";
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import type {
  ICue
} from "../../../interaction";

/** 仅在奶糖位于桌面时订阅庭院试放，提醒与照顾由桌宠调度器统一处理。 */
const desktop = {

  /**
   * 同步试放的成长阶段，停止试放后恢复桌面实际年龄。
   * @param update 暂时覆盖的年龄，null 表示清除。
   * @returns 取消订阅的函数。
   */
  subscribe(update: (stage: IAvatarProps["stage"] | null) => void): () => void {
    return bridge.pets.avatars.onCatPreview(update);
  },

  /**
   * 将互动指令翻译为猫咪特有的短动作，其他指令留给日常动作调度。
   * @param cue 当前互动的姿势与特效。
   * @returns 触发对应姿态的模型输入。
   */
  input(cue: ICue): Partial<IAvatarProps> {
    const nuzzle = cue.effect === "nod" && cue.gesture === "reach";

    const look = cue.effect === "peek" && !cue.gesture ? "look" : undefined;

    const action = nuzzle ? "nuzzle" : look;

    return {
      catAction: action,
      refreshKey: action
    };
  }
};

export default desktop;
