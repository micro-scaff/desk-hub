import type {
  JSX
} from "react";

import type IAvatarProps from "../../contracts/IAvatarProps";
import useAvatarCanvas from "../../../hooks/useAvatarCanvas";
import mount from "./mount";

/**
 * 仅对角色本身的区域使用独立三维画布。
 * @param props 当前形象和动作输入。
 * @returns 三维场景挂载节点。
 */
export default function Model(props: IAvatarProps): JSX.Element {
  const ref = useAvatarCanvas(props, mount);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{
        display: "block",
        width: "100%",
        aspectRatio: 1
      }} />
  );
}
