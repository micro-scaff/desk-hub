/** 区分主动结伴和由附近照顾、拖放等触发的演出。 */
import type {
  TPetKind
} from "../../types";
import type IActor from "../stage/IActor";
import choosePair from "./choosePair";
import chooseStory from "./chooseStory";
import type TStory from "./TStory";

const reactions = {
  pet: "jealous",
  feed: "share",
  rest: "nap",
  stretch: "copy"
} as const satisfies Record<string, TStory>;

interface ISource {
  kind: TPetKind;
  action: keyof typeof reactions;
}

/**
 * 首次同屏轮换开场，日常按性格和物种挑选剧情。只有自动结伴可以跨越邻近距离。
 * @param actors 本次就绪的角色。
 * @param source 同屏问候、日常结伴或用户指定的事件来源。
 * @param recent 当前桌面最近演过的剧情。
 * @returns 剧情和两个角色；附近没有合适搭档时返回空。
 */
export default function castStory(actors: IActor[], source?: ISource | "welcome" | "visit", recent: readonly TStory[] = []): ReturnType<typeof chooseStory> | undefined {
  if (typeof source === "string") {
    const [
      a,
      b
    ] = actors;

    if (!a || !b || a.kind === b.kind) {
      return;
    }

    return chooseStory(a, b, recent, source === "welcome" || recent.at(-1) === "greet");
  }

  const pair = choosePair(actors, source?.kind);

  if (pair) {
    return source ? [
      reactions[source.action],
      ...pair
    ] : chooseStory(...pair, recent);
  }
}
