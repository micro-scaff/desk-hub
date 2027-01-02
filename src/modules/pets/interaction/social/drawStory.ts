/** 在不打乱物种分工和性格权重的前提下，优先抽取近期没玩过的剧情。 */
import type IActor from "../stage/IActor";
import type TStory from "./TStory";

type TCast = [TStory, IActor, IActor];

/**
 * 固定位置时可选项目较少，从最早出现的项目开始解除限制。
 * @param first 第一个角色。
 * @param second 第二个角色。
 * @param choices 通用剧情，重复出现的项目有更高权重。
 * @param specials 有明确角色分工的物种彩蛋。
 * @param recent 当前桌面最近演过的项目。
 * @returns 选中的剧情及出场顺序。
 */
export default function drawStory(first: IActor, second: IActor, choices: TStory[], specials: TCast[], recent: readonly TStory[]): TCast {
  const excluded = new Set(recent);

  const candidates = [
    ...choices,
    ...specials.map(cast => {
      return cast[0];
    })
  ];

  for (const previous of recent) {
    if (candidates.some(name => {
      return !excluded.has(name);
    })) {
      break;
    }

    excluded.delete(previous);
  }

  const scenes = choices.filter(name => {
    return !excluded.has(name);
  });

  const pairs = specials.filter(cast => {
    return !excluded.has(cast[0]);
  });

  if (pairs.length > 0 && (scenes.length === 0 || Math.random() < .42)) {
    return pairs[Math.floor(Math.random() * pairs.length)];
  }

  const story = scenes[Math.floor(Math.random() * scenes.length)];

  return Math.random() < .5 ? [
    story,
    first,
    second
  ] : [
    story,
    second,
    first
  ];
}
