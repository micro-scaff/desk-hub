import type {
  JSX
} from "react";

import type IAvatarProps from "../contracts/IAvatarProps";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import {
  ImageAvatar
} from "../image";

const renderers: Partial<Record<IAvatarSelection["active"], typeof ImageAvatar>> = {
  image: ImageAvatar
};

/**
 * 庭院与桌面独立挂载形象，未开放的类型暂用内置图集，不修改原档案。
 * @param props 当前形象偏好和动作。
 * @param props.selection 当前宠物独立保存的形象选择。
 * @returns 当前可用的形象组件。
 */
export default function AvatarHost({
  selection, ...motion
}: IAvatarProps & { selection?: IAvatarSelection }): JSX.Element {
  const active = selection?.active;

  const Renderer = typeof active === "string" && Object.hasOwn(renderers, active)
    ? renderers[active] ?? ImageAvatar : ImageAvatar;

  return <Renderer {...motion} />;
}
