import type {
  JSX
} from "react";

import type IAvatarProps from "@/shared/avatar/IAvatarProps";
import schema from "@/shared/avatar/config";

import useAvatarCanvas from "../useAvatarCanvas";
import Painter from "./Painter";
import drawPet from "./drawPet";
import styles from "./Cartoon.module.css";

const create: Parameters<typeof useAvatarCanvas>[1] = canvas => {
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("无法创建二维画布");
  }

  let painter: Painter | undefined;

  let last: IAvatarProps | undefined;

  return {
    paint: (input, motion, size) => {
      if (!painter || !last || last.parameters !== input.parameters || last.kind !== input.kind) {
        const coat = input.parameters ?? schema.defaults(input.kind);

        if (!schema.valid(coat)) {
          throw new Error("外观参数无效");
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
      className={styles.avatar} />
  );
}
