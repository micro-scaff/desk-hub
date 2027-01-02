/** 互动姿势与相对位置描述。 */
import type IPoint from "../../types/geometry/IPoint";
import type IAvatarProps from "../../types/avatar/IAvatarProps";

/** 单次动作的目标位移以像素表示，旋转以度表示。 */
interface ICue {
  from?: IPoint;
  action?: "roll";
  pose?: IAvatarProps["pose"];
  facing?: IAvatarProps["facing"];
  dx?: number;
  dy?: number;
  tilt?: number;
  effect?: "bounce" | "shake" | "roll" | "nod" | "sway" | "flip" | "peek" | "squash";
  front?: boolean;
  edge?: "left" | "right";
  gait?: IAvatarProps["gait"];
  gesture?: IAvatarProps["gesture"];
}

export type { ICue as default };
