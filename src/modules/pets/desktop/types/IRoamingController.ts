/** 描述单只桌宠的漫游控制协议。 */
import type IPoint from "../../types/geometry/IPoint";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type {
  IPet
} from "../../types";

/**
 * 单只桌面宠物的漫游、手动定位和互动控制。
 */
interface IRoamingController {

  /**
   * 独立暂停演出参与者，保留原有悬停与照顾状态。
   * @param held 是否参演。
   * @returns {void} 无返回值。
   */
  hold: (held: boolean) => void;
  readonly directed: boolean;

  /**
   * 从宠物当前位置切换漫游策略。
   * @param mode 新的活动、安静或固定模式。
   * @returns {void} 无返回值。
   */
  setMode: (mode: NonNullable<IPet["roamingMode"]>) => void;

  /**
   * 在活跃漫游模式下请求宠物移动到目标点。
   * @param target 桌面宠物层内的目标坐标。
   * @returns {void} 无返回值。
   */
  moveTo: (target: IPoint) => void;

  /**
   * 临时播放一次互动动作，结束后恢复漫游状态。
   * @param pose 互动时的动作。
   * @param duration 可选的持续毫秒数，省略时使用动作默认时长。
   * @returns {void} 无返回值。
   */
  react: (pose: IAvatarProps["pose"], duration?: number) => void;

  /**
   * 同步指针悬停和持续交互状态。
   * @param inside 是否悬停，持续占用交互时传入 hold。
   * @returns {void} 无返回值。
   */
  hover: (inside: boolean | "hold") => void;

  /**
   * 拖动时中断当前路线并更新宠物位置。
   * @param position 宠物在可移动区域内的新位置。
   * @returns {void} 无返回值。
   */
  drag: (position: IPoint) => void;

  /**
   * 结束拖动并以释放位置作为下一段漫游的起点。
   * @returns {void} 无返回值。
   */
  drop: () => void;

  /**
   * 清除当前路线和互动计时器。
   * @returns {void} 无返回值。
   */
  stop: () => void;
}

export type { IRoamingController as default };
