import type IAvatarProps from "./IAvatarProps";

/**
 * 模块提供的形象来源和可预览动作，包含模块可提供通用反馈的动作。
 */
interface IAvatarCapabilities {
  generation: "upload" | "procedural" | "model";
  poses: readonly IAvatarProps["pose"][];
}

export type { IAvatarCapabilities as default };
