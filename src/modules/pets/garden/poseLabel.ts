import t from "@/i18";

import type IAvatarProps from "../contracts/IAvatarProps";

/**
 * 图鉴和外观编辑器共用试播名称，移动动作根据物种显示为飞翔、蹦跳或爬行等。
 * @param kind 宠物物种。
 * @param pose 试播的动作。
 * @returns 当前语言下的动作名。
 */
export default function poseLabel(kind: IAvatarProps["kind"], pose: IAvatarProps["pose"]): string {
  if (pose === "run" && kind !== "cat" && kind !== "dog") {
    return t(`pets:move_${kind}`);
  }

  return t(pose === "pet" ? "pets:petting" : `pets:${pose}`);
}
