import type {
  IPetHome,
  IPetReaction
} from "../types";
import careStatus from "./main/careStatus";

/**
 * 档案落盘后更新提示依据，保留另一只宠物尚未结束的反馈。
 * @param home 当前猫狗档案。
 * @param reaction 本次照顾产生的展示信息。
 * @returns {void} 无返回值。
 */
export default function markCare(home: IPetHome, reaction?: IPetReaction): void {
  careStatus.home = home;

  if (reaction?.pose === "feed") {
    careStatus.deadlines.delete(reaction.kind);
  }

  if (reaction) {
    careStatus.reactions.set(reaction.kind, reaction);
  }
}
