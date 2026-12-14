/** 庭院里短暂显示的宠物动作和互动气泡。 */
import type TCareAction from "./TCareAction";
import type TPetKind from "./TPetKind";

interface IPetReaction {
  kind: TPetKind;
  pose: TCareAction;
  message: string;
}

export type { IPetReaction as default };
