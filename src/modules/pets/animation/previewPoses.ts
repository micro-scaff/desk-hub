import type IAvatarProps from "../contracts/IAvatarProps";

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
