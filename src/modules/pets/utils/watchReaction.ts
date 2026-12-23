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
  const api = window.deskHub.pets;

  let pending = true;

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
