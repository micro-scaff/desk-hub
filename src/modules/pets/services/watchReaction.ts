/** 在庭院和桌面间同步进行中的照顾动作。 */
import bridge from "../ipc/bridge";
import type {
  IPetReaction,
  TPetKind
} from "../types";

/**
 * 恢复未结束的照顾并订阅新动作，避免较早的异步读取覆盖新反馈。
 * @param kind 当前展示的宠物。
 * @param show 接收仍有效的动作及剩余毫秒数。
 * @returns 停止订阅的方法。
 */
export default function watchReaction(kind: TPetKind, show: (reaction: IPetReaction, remaining: number) => void): () => void {
  const api = bridge.pets;

  let pending = true;

  /**
   * 仅展示尚未结束的动作。
   * @param reaction 主进程提供的动作及其截止时间。
   * @returns {void} 无返回值。
   */
  function present(reaction: IPetReaction): void {
    const remaining = reaction.until - Date.now();

    if (remaining > 0) {
      show(reaction, remaining);
    }
  }

  const off = api.onChange((_home, changed, _action, reaction) => {
    if (!(changed === kind && reaction)) {
      return;
    }

    pending = false;
    present(reaction);
  });

  void api.reaction(kind).then(reaction => {
    if (pending && reaction) {
      present(reaction);
    }
  }).catch(error => {
    if (pending) {
      console.warn(error);
    }
  });

  return () => {
    pending = false;
    off();
  };
}
