import type TCareAction from "./TCareAction";
import type TPetKind from "./TPetKind";

/**
 * 仅在当前会话展示的互动反馈，庭院和桌面共用同一个结束时间戳。
 */
interface IPetReaction {
  kind: TPetKind;
  pose: TCareAction;
  until: number;
  gain: number;
  advanced: boolean;
}

export type { IPetReaction as default };
