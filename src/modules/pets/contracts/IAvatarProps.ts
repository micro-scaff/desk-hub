/** 在公共形象参数之上提供桌面专属的视线与动作。 */
import type IAvatarInput from "@/shared/avatar/IAvatarProps";

import type TPetKind from "../types/TPetKind";

/**
 * 将公共绘制输入限定在宠物图鉴的有效 ID 范围内。
 */
type TAvatarProps = IAvatarInput<TPetKind> & {
  gaze?: { x: number;
y: number;
weight: number; };
  gesture?: "carry" | "reach" | "tickle" | "wink" | "yawn";
};

export type { TAvatarProps as default };
