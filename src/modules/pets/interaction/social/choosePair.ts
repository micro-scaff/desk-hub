/**
 * 从当前空闲宠物中挑选一组近邻，避免让桌面两端的角色突然横穿工作区。
 */
import type {
  TPetKind
} from "../../types";
import type {
  IActor
} from "../index";

interface ICandidate {
  pair: [IActor, IActor];
  weight: number;
}

/**
 * 按相对距离和双向熟悉度抽取伙伴。指定触发者时，它始终排在第一位。
 * @param actors 已开启互动并允许参与的宠物。
 * @param source 触发照顾或抚摸的宠物。
 * @returns 相邻的一对角色，没有伙伴时为空。
 */
export default function choosePair(actors: IActor[], source?: TPetKind): [IActor, IActor] | undefined {
  const choices: ICandidate[] = [];

  let total = 0;

  for (const [
    index,
    a
  ] of actors.entries()) {
    if (source && source !== a.kind) {
      continue;
    }

    const others = source ? actors : actors.slice(index + 1);

    for (const b of others) {
      const distance = Math.hypot(b.x - a.x, b.y - a.y) * 2 / (a.size + b.size);

      if (a.kind !== b.kind && distance <= (source ? 3.5 : 2.7)) {
        const times = Math.max(a.friends[b.kind] ?? 0, b.friends[a.kind] ?? 0);

        // 限制熟悉度加成，让刚领养的宠物也有机会加入。
        const affinity = 1 + Math.min(3, Math.sqrt(times));

        const weight = affinity / Math.max(1, distance);

        choices.push({
          pair: [
            a,
            b
          ],
          weight
        });
        total += weight;
      }
    }
  }

  let ticket = Math.random() * total;

  for (const {
    pair, weight
  } of choices) {
    ticket -= weight;

    if (ticket < 0) {
      return pair;
    }
  }

  return undefined;
}
