/** 桌宠挂载期间向互动调度器提供的实时状态。 */
import type {
  IPet,
  TPetKind
} from "../../types";
import type IRoamingController from "../../desktop/types/IRoamingController";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type ICue from "./ICue";

/** 当前桌面实例，照顾和提醒始终优先于演出。 */
interface IPlayer {
  element: HTMLElement;
  kind: TPetKind;
  pet: IPet;
  stage?: IAvatarProps["stage"];
  controller: IRoamingController;
  notice: boolean;
  menu: boolean;
  busyUntil: number;
  gaze: NonNullable<IAvatarProps["gaze"]>;
  show: (cue?: ICue) => void;
}

export type { IPlayer as default };
