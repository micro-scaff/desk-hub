import type {
  IPoint
} from "@/shared/utils/geometry";

import type IAvatarProps from "../contracts/IAvatarProps";

/**
 * 单只桌面宠物的漫游、手动定位和互动控制。
 */
interface IRoamingController {
  moveTo: (target: IPoint) => void;
  react: (pose: IAvatarProps["pose"], duration?: number) => void;
  hover: (inside: boolean | "hold") => void;
  drag: (position: IPoint) => void;
  drop: () => void;
  stop: () => void;
}

export type { IRoamingController as default };
