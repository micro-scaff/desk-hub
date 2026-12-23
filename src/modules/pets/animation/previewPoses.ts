import type IAvatarProps from "../contracts/IAvatarProps";

/**
 * 内置形象共用的预览顺序，动作受限的模块可自行提供子集。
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
