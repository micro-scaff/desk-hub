/** 一段互动开始时的角色快照，原点位于工作区左上方。 */
import type {
  TPetKind
} from "../../types";
import type {
  TPersonality
} from "../memory";

/** 参与者中心、身位像素与行为偏好。 */
interface IActor {
  kind: TPetKind;
  x: number;
  y: number;
  size: number;
  movable: boolean;
  personality: TPersonality;
  friends: Partial<Record<TPetKind, number>>;
}

export type { IActor as default };
