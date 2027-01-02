/** 在公共形象参数之上提供桌面专属的视线与动作。 */
import type IAvatarInput from "@/shared/avatar/IAvatarProps";

import type TModelAction from "./TModelAction";
import type TPetKind from "../types/TPetKind";
import type ICatInput from "../model/cat/runtime/ICatInput";

/**
 * 将公共绘制输入限定在宠物图鉴的有效 ID 范围内。
 */
type TAvatarProps = IAvatarInput<TPetKind> & ICatInput & {

  /** 选择本物种的动作，供试播和桌面交互使用。 */
  action?: TModelAction;

  /** 手动调整专属动作或调试参数后唤醒暂停的渲染会话。 */
  refreshKey?: unknown;
  gaze?: { x: number;
y: number;
weight: number; };
  gesture?: "carry" | "reach" | "tickle" | "wink" | "yawn";
};

export type { TAvatarProps as default };
