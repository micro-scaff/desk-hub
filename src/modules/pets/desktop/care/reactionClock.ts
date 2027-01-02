/** 独立保持照顾展示截止时间，避免短暂互动覆盖正在进行的照顾。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import careDuration from "../../domain/care/careDuration";
import type IRoamingController from "../types/IRoamingController";

/**
 * 创建与漫游时钟互不覆盖的照顾状态。
 * @param sync 开始和结束时刷新角色。
 * @returns 当前姿态及替换、销毁方法。
 */
export default function reactionClock(sync: () => void): Pick<IRoamingController, "react" | "stop"> & {readonly pose?: IAvatarProps["pose"]} {
  let timer: number | undefined;

  let active: IAvatarProps["pose"] | undefined;

  return {
    get pose() {
      return active;
    },
    react(pose, duration = careDuration(pose)) {
      if (pose === "pet" && active && active !== "pet") {
        return;
      }

      window.clearTimeout(timer);
      active = pose;
      sync();
      timer = window.setTimeout(() => {
        active = undefined;
        sync();
      }, duration);
    },
    stop() {
      window.clearTimeout(timer);
    }
  };
}
