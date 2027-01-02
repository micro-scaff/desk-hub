/** 同步桌宠偏好与系统减少动态效果设置。 */
import type IRoamingController from "../types/IRoamingController";
import type {
  IPet
} from "../../types";

/**
 * 将系统减少动态偏好与当前漫游模式合并，同步至已有控制器。
 * @param controller 当前宠物的漫游控制器。
 * @param mode 档案中选择的漫游模式。
 * @returns 取消系统偏好监听的方法。
 */
export default function watchRoamingMode(controller: IRoamingController | undefined, mode: NonNullable<IPet["roamingMode"]>): () => void {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

  const apply = (): void => {
    controller?.setMode(preference.matches ? "fixed" : mode);
  };

  apply();
  preference.addEventListener("change", apply);

  return () => {
    preference.removeEventListener("change", apply);
  };
}
