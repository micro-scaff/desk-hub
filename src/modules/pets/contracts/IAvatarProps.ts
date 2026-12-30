import type IAvatarInput from "@/shared/avatar/IAvatarProps";

import type TPetKind from "../types/TPetKind";

/**
 * 将公共绘制输入限定在宠物图鉴的有效 ID 范围内。
 */
type TAvatarProps = IAvatarInput<TPetKind>;

export type { TAvatarProps as default };
