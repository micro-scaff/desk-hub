import type {
  JSX
} from "react";

import t from "@/i18";

import useAvatarCanvas from "../../../hooks/useAvatarCanvas";
import type IAvatarProps from "../../contracts/IAvatarProps";
import preset from "../config/preset";
import valid from "../config/valid";
import Painter from "./Painter";
import drawPet from "./drawPet";

const create: Parameters<typeof useAvatarCanvas>[1] = canvas => {
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error(t("pets:avatarArt_canvas"));
  }

  let painter: Painter | undefined;

  let last: IAvatarProps | undefined;

  return {
    paint: (input, motion, size) => {
      if (!painter || !last || last.parameters !== input.parameters || last.kind !== input.kind) {
        const coat = input.parameters ?? preset(input.kind);

        if (!valid(coat)) {
          throw new Error(t("pets:avatarArt_bad"));
        }

        last = input;
        painter = new Painter(ctx, coat);
      }

      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size;
        canvas.height = size;
      }

      drawPet(painter, input, motion, size);
    }
  };
};

/**
 * 本地卡通画布，仅在当前形象可见时绘制。
 * @param props 当前角色和姿态。
 * @returns 自适应宿主尺寸的透明画布。
 */
export default function Cartoon(props: IAvatarProps): JSX.Element {
  const ref = useAvatarCanvas(props, create);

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
