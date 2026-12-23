import policy from "../domain/policy";
import type IReminderHost from "./IReminderHost";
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
      if (!enabled || !this.home?.[kind].roaming) {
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

  get cat(): boolean {
    return Boolean(this.home?.cat.roaming);
  }

  get dog(): boolean {
    return Boolean(this.home?.dog.roaming);
  }

  current(kind: TPetKind): IPetReaction | undefined {
    const reaction = this.reactions.get(kind);

    return reaction && reaction.until > Date.now() ? reaction : undefined;
  }
}

export default new CareStatus();
