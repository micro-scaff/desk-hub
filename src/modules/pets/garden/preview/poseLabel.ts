/** 将动作意图映射为物种专属的本地化名称。 */
import t from "../../i18";
import type IAvatarProps from "../../types/avatar/IAvatarProps";

const actions: Partial<Record<IAvatarProps["pose"], string>> = {
  run: "move",
  feed: "meal",
  play: "game"
};

/**
 * 图鉴和编辑器使用实际动作名称，庭院照顾按钮保持统一。
 * @param kind 预览物种。
 * @param pose 动作意图。
 * @returns 当前语言下的动作名。
 */
export default function poseLabel(kind: IAvatarProps["kind"], pose: IAvatarProps["pose"]): string {
  const action = actions[pose];

  if (action) {
    return t(`pets:${action}_${kind}`);
  }

  return t(pose === "pet" ? "pets:petting" : `pets:${pose}`);
}
