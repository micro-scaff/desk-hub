/** 定义外观编辑器中可选动作的展示顺序。 */
import type IAvatarProps from "../types/avatar/IAvatarProps";

/**
 * 卡通宠物外观编辑器中的动作试播顺序。
 */
const previewPoses: readonly IAvatarProps["pose"][] = [
  "idle",
  "run",
  "pet",
  "feed",
  "play",
  "rest",
  "stretch"
];

export default previewPoses;
