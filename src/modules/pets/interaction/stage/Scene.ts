/** 一次演出统一拥有临时姿态、道具、面板和计时器。 */
import {
  createElement
} from "react";
import type {
  ReactNode
} from "react";

import type IPoint from "../../types/geometry/IPoint";
import type {
  TPetKind
} from "../../types";
import type IStage from "./IStage";
import type IPlayer from "./IPlayer";
import MovingProp from "./MovingProp";
import Timeline from "./Timeline";
import perform from "./perform";

/** 可中断的场景时钟，自动清场时恢复原有路线。 */
export default class Scene extends Timeline implements IStage {
  private players: Map<TPetKind, IPlayer>;

  private update: (view: ReactNode) => void;

  private done: () => void;

  private cast = new Map<TPetKind, ReturnType<typeof perform>>();

  private icons = new Map<number, ReactNode>();

  private panel?: ReactNode;

  private serial = 0;

  readonly reduced: boolean;

  exclusive = false;

  track?: (point: IPoint) => void;

  tap?: (kind: TPetKind) => boolean;

  /**
   * 安排或更新角色的动作。
   * @param actor 参与者快照。
   * @param at 开始延迟。
   * @param duration 持续毫秒数。
   * @param cue 目标姿态。
   * @returns {void} 无返回值。
   */
  act: IStage["act"] = (actor, at, duration, cue) => {
    const player = this.players.get(actor.kind);

    if (!player || this.stopped) {
      return;
    }

    let member = this.cast.get(actor.kind);

    if (!member) {
      member = perform(player, actor, this.reduced);
      this.cast.set(actor.kind, member);
    }

    this.keep(at + duration);
    this.after(at, () => {
      member.play(cue, duration);
    });
  };

  /**
   * 按照演出协议添加透明道具。
   * @param icon 道具。
   * @param at 开始延迟。
   * @param duration 持续毫秒数。
   * @param from 起点。
   * @param to 终点。
   * @param color 颜色。
   * @param size 图案宽度，单位像素。
   * @param via 可选的等时间隔途经点。
   * @returns {void} 无返回值。
   */
  prop: IStage["prop"] = (icon, at, duration, from, to, color, size, via) => {
    this.keep(at + duration);
    this.after(at, () => {
      const key = ++this.serial;

      this.icons.set(key, createElement(MovingProp, {
        key,
        icon,
        from,
        to,
        via,
        size,
        color,
        duration,
        reduced: this.reduced
      }));
      this.display(this.panel);
      this.after(duration, () => {
        this.icons.delete(key);
        this.display(this.panel);
      });
    });
  };

  /**
   * 创建共享演出，只有实际参加的宠物会暂停漫游。
   * @param players 当前已挂载宠物。
   * @param reduced 是否减少动态。
   * @param update 更新桌面附加内容。
   * @param done 交还场景所有权。
   */
  constructor(players: Map<TPetKind, IPlayer>, reduced: boolean, update: (view: ReactNode) => void, done: () => void) {
    super();
    this.players = players;
    this.reduced = reduced;
    this.update = update;
    this.done = done;
    this.keep(100);
  }

  /**
   * 演出完成后先收起面板，再恢复原位。
   * @returns {void} 无返回值。
   */
  protected finish(): void {
    this.track = undefined;
    this.tap = undefined;
    this.display(null);

    for (const member of this.cast.values()) {
      member.play({}, 350);
    }

    this.after(355, () => {
      this.stop();
    });
  }

  /**
   * 刷新附加面板并保留其他正在移动的道具。
   * @param panel 要显示的内容。
   * @returns {void} 无返回值。
   */
  display(panel: ReactNode): void {
    if (this.stopped) {
      return;
    }

    this.panel = panel;
    this.update([
      panel,
      ...this.icons.values()
    ]);
  }

  /**
   * 判断指定角色是否需要释放。
   * @param kind 角色标识。
   * @returns 是否参与本场。
   */
  has(kind: TPetKind): boolean {
    return this.cast.has(kind);
  }

  /**
   * 撤销动作、计时和面板。过期的异步回调无法再次显示内容。
   * @returns {void} 无返回值。
   */
  stop(): void {
    if (this.stopped) {
      return;
    }

    this.dispose();

    for (const member of this.cast.values()) {
      member.stop();
    }

    this.update(null);
    this.done();
  }
}
