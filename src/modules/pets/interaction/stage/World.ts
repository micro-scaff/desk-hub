/** 管理同一显示器上所有桌宠的互动优先级。 */
import type {
  ReactNode
} from "react";

import type TStory from "../social/TStory";
import type TMemoryEvent from "../memory/TMemoryEvent";
import bridge from "../../ipc/bridge";
import type IPoint from "../../types/geometry/IPoint";
import type {
  IPet,
  IPetHome,
  TPetKind
} from "../../types";
import type IActor from "./IActor";
import type IPlayer from "./IPlayer";
import Scene from "./Scene";
import snapshot from "./snapshot";

/** 每个浮层单独维护运行时，不持久化光标位置和手势。 */
export default class World {
  private update: (view: ReactNode) => void;

  readonly players = new Map<TPetKind, IPlayer>();

  readonly preference = window.matchMedia("(prefers-reduced-motion: reduce)");

  frequency: IPetHome["frequency"] = "natural";

  scene?: Scene;

  point?: IPoint;

  passive = false;

  external = false;

  nextInvite = 0;

  readonly recentStories: TStory[] = [];

  nextStory = 0;

  greetingAt = 0;

  /**
   * 创建当前工作区的调度器。
   * @param update 绘制附加界面。
   */
  constructor(update: (view: ReactNode) => void) {
    this.update = update;
  }

  /**
   * 检查主动互动是否会打断用户。
   * @returns 当前是否暂停新事件。
   */
  get blocked(): boolean {
    return this.passive || this.external || document.hidden || Boolean(document.querySelector("[data-pet-grab]"))
      || [
        ...this.players.values()
      ].some(player => {
        return player.notice;
      });
  }

  /**
   * 暂停已有邀请并重新应用互动间隔。
   * @param frequency 共享频率设置，未指定时默认自然。
   * @returns {void} 无返回值。
   */
  configure(frequency: IPetHome["frequency"] = "natural"): void {
    if (frequency === this.frequency) {
      return;
    }

    this.scene?.stop();
    this.frequency = frequency;
    this.nextInvite = 0;
    this.greetingAt = Date.now() + 3200;
  }

  /**
   * 更新角色偏好和临时占用，提醒、尺寸或模式变化时回收当前演出。
   * @param kind 宠物标识。
   * @param pet 最新档案。
   * @param notice 是否正在展示通知。
   * @param menu 是否打开了悬停菜单。
   * @param stage 当前实际绘制的成长阶段，包含临时试放。
   * @returns {void} 无返回值。
   */
  sync(kind: TPetKind, pet: IPet, notice: boolean, menu: boolean, stage: IPlayer["stage"]): void {
    const player = this.players.get(kind);

    if (!player) {
      return;
    }

    const changed = pet.roamingMode !== player.pet.roamingMode || pet.desktopScale !== player.pet.desktopScale || pet.interaction !== player.pet.interaction
      || (kind !== "cat" && player.stage !== undefined && player.stage !== stage && this.scene?.has(kind));

    // 新伙伴上桌或重新允许互动时才安排问候，普通档案更新不重复播放。
    if (this.players.size === 2 && (player.stage === undefined || pet.interaction !== player.pet.interaction)) {
      this.greetingAt = Date.now() + 3200;
    }

    player.pet = pet;
    player.stage = stage;
    player.notice = notice;
    player.menu = menu;

    if (notice || changed) {
      this.scene?.stop();
      player.show();
    }
  }

  /**
   * 排除照顾、提醒和右键定位中的角色。
   * @param player 待检查的宠物。
   * @param companion 是否仅参加同伴表演，不启用手势、菜单或记忆。
   * @returns 当前是否能加入一段新互动。
   */
  free(player: IPlayer, companion = false): boolean {
    const enabled = player.pet.interaction ?? companion;

    return Boolean(enabled && !player.notice && player.busyUntil <= Date.now()
      && !player.element.dataset.petGrab && !player.controller.directed);
  }

  /**
   * 筛选全场可参与的角色。照顾来源只作为旁观目标。
   * @param source 用户主动指定的宠物。
   * @param companion 是否仅筛选自动同伴表演中的角色。
   * @returns 可用角色快照。
   */
  actors(source?: TPetKind, companion = false): IActor[] {
    const actors: IActor[] = [];

    for (const player of this.players.values()) {
      if (player.kind === source ? player.pet.interaction : !player.menu && this.free(player, companion)) {
        actors.push(snapshot(player, this.preference.matches));
      }
    }

    return actors;
  }

  /**
   * 建立本次互动，互斥的演出不会同时抢占宠物。
   * @param companions 是否由同屏的两只宠物主动发起。
   * @returns 本次演出时钟。
   */
  begin(companions = false): Scene {
    this.scene?.stop();
    this.scene = new Scene(this.players, this.preference.matches, this.update, () => {
      this.scene = undefined;
      const normal = companions ? 35_000 : 65_000;

      this.nextStory = Date.now() + (this.frequency === "active" ? 16_000 : (this.frequency === "quiet" ? 180_000 : normal));
    });

    return this.scene;
  }

  /**
   * 为参与过互动的宠物记下偏好，失败时仍正常结束无奖励演出。
   * @param kind 当前宠物。
   * @param event 已完成的互动。
   * @returns {void} 无返回值。
   */
  remember(kind: TPetKind, event: TMemoryEvent): void {
    void bridge.pets.interaction.remember(kind, event).catch(error => {
      console.warn(error);
    });
  }
}
