/** 区分物种独立骨架与沿用离线制图模板的骨架。 */
import type TTemplateSkeleton from "./TTemplateSkeleton";

/**
 * 独立骨架必须提供分阶段图集并在模型注册表中实现。
 */
type TSkeleton = "cat" | TTemplateSkeleton;

export type { TSkeleton as default };
