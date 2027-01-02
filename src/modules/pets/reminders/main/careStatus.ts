/** 保存最近一次成功结算的照顾状态和临时反馈。 */
import kinds from "../../species/kinds";
import policy from "../domain/policy";
import type IReminderHost from "../../types/host/IReminderHost";
import type {
  IPetHome,
  IPetReaction,
  TPetKind
} from "../../types";

/**
 * 跟随成功写入的档案更新，照顾反馈仅存于主进程，重开桌面时可继续播放。
 */
class CareStatus {
  home?: IPetHome;

  reactions = new Map<TPetKind, IPetReaction>();

  deadlines = new Map<TPetKind, number>();

  /**
   * 只有真实显示后被忽略的喂食提示才进入宽限期。
   * @param kind 提示对应的宠物。
   * @returns {void} 无返回值。
   */
  missed(kind: TPetKind): void {
    if (policy.missedFeedXp > 0 && !this.current(kind) && !this.deadlines.has(kind)) {
      this.deadlines.set(kind, performance.now() + policy.feedGraceSeconds * 1000);
    }
  }

  /**
   * 先移除到期记录再提交，防止重入或保存失败造成重复扣分。
   * @param enabled 宠物和随机照顾提示是否可用。
   * @param care 受限的主进程结算入口。
   * @returns {void} 无返回值。
   */
  settle(enabled: boolean, care: IReminderHost["care"]): void {
    for (const [
      kind,
      deadline
    ] of this.deadlines) {
      if (!enabled || !this.roaming(kind)) {
        this.deadlines.delete(kind);
      } else if (performance.now() >= deadline) {
        this.deadlines.delete(kind);

        try {
          care(kind, "missedFeed");
        } catch (error) {
          console.warn(error);
        }
      }
    }
  }

  /**
   * 检查当前档案中的漫游开关，未领养的宠物不接收气泡。
   * @param kind 要检查的物种。
   * @returns 是否正在桌面漫游。
   */
  roaming(kind: TPetKind): boolean {
    return Boolean(this.home?.[kind]?.roaming);
  }

  /**
   * 优先选择可接收提醒的空闲宠物。事务可在所有宠物均忙碌时继续提醒。
   * @param free 是否仅允许没有进行照顾动作的宠物。
   * @returns 匹配的物种标识，无可用宠物时返回空。
   */
  companion(free: boolean): TPetKind | undefined {
    return kinds.find(kind => {
      return this.roaming(kind) && (!free || !this.current(kind));
    });
  }

  /**
   * 查找当前仍有效的动作。
   * @param kind 物种标识。
   * @returns 未过期的动作反馈。
   */
  current(kind: TPetKind): IPetReaction | undefined {
    const reaction = this.reactions.get(kind);

    return reaction && reaction.until > Date.now() ? reaction : undefined;
  }
}

/**
 * 主进程共享的宠物照顾状态，供桌面动作与提醒结算使用。
 */
export default new CareStatus();
