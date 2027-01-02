/**
 * 定义首次使用与版本升级时展示的步骤。
 */
import type IHomePresentation from "./IHomePresentation";
import type TGuideStep from "./TGuideStep";

/**
 * 首次使用时介绍常用功能，升级后统一展示当前版本提示。
 * @param type 本轮引导类型。
 * @returns 按播放顺序排列的步骤。
 */
export default function guideSteps(type: IHomePresentation["type"]): TGuideStep[] {
  if (type === "update") {
    return [
      "update"
    ];
  }

  return [
    "welcome",
    "capture",
    "shortcuts",
    "search",
    "workspace",
    "pets"
  ];
}
