/**
 * 将演出按角色依次编排，避免手动累加延时或遗忘前一段的落点。
 */
import type {
  LucideIcon
} from "lucide-react";

import clamp from "../../utils/math/clamp";
import type IPoint from "../../types/geometry/IPoint";
import type {
  IActor,
  ICue,
  IStage
} from "../index";

type TMark = Partial<IPoint> & Pick<ICue, "tilt" | "front" | "facing" | "gesture" | "airborne">;

/**
 * 保存本场内某一角色的落点和下一段动作的开始时间，只向舞台提交一次性指令。
 */
export default class Performer {
  readonly actor: IActor;

  readonly stage: IStage;

  readonly fixed: boolean;

  readonly witness: boolean;

  readonly size: number;

  x: number;

  y: number;

  time = 0;

  direction = 1;

  /**
   * 为本次演出建立虚拟排练位置。
   * @param stage 桌面共用舞台。
   * @param actor 角色在漫游暂停时的快照。
   * @param witness 是否只供其他角色参考，禁止接管它的动作。
   */
  constructor(stage: IStage, actor: IActor, witness = false) {
    this.actor = actor;
    this.stage = stage;
    this.fixed = witness || !actor.movable;
    this.witness = witness;
    this.size = actor.size;
    this.x = actor.x;
    this.y = actor.y;
  }

  /**
   * 在上一动作结束时接续姿势，未指定坐标时沿用当前落点。
   * @param duration 动作时长，单位毫秒。
   * @param pose 现有骨架姿势。
   * @param effect 附加的局部表情或身体反应。
   * @param mark 目标中心及朝向、层次等附加要求。
   * @returns {void} 无返回值。
   */
  act(duration: number, pose: ICue["pose"], effect?: ICue["effect"], mark: TMark = {}): void {
    const {
      x = this.x, y = this.y, ...extra
    } = mark;

    const previous = this.x;

    if (!this.fixed) {
      const radius = this.size / 2;

      this.x = clamp(x, radius, window.innerWidth - radius);
      this.y = clamp(y, radius, window.innerHeight - radius);
    }

    const delta = this.x - previous;

    if (!this.witness) {
      this.stage.act(this.actor, this.time, duration, {
        pose,
        effect,
        dx: this.x - this.actor.x,
        dy: this.y - this.actor.y,
        facing: (Math.abs(delta) > 2 ? delta : this.direction) > 0 ? "right" : "left",
        ...extra
      });
    }

    this.time += duration;
  }

  /**
   * 用上浮的道具传达情绪。角色靠近上边界时放在面前。
   * @param icon 情绪图案。
   * @param color 图案颜色。
   * @param duration 道具可见时长，单位毫秒。
   * @returns {void} 无返回值。
   */
  emote(icon: LucideIcon, color: string, duration = 820): void {
    const size = clamp(this.size * .23, 18, 32);

    const x = this.x + this.direction * this.size * .27;

    const y = Math.max(this.y - this.size * .43, size * 1.5);

    this.stage.prop(icon, this.time, duration, {
      x,
      y
    }, {
      x,
      y: y - size
    }, color, size);
  }
}
