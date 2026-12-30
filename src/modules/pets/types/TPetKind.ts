import type kinds from "@/shared/avatar/kinds";

/**
 * 物种清单同时约束养成档案的键与形象输入，改名不改变身份。
 */
type TPetKind = typeof kinds[number];

export type { TPetKind as default };
