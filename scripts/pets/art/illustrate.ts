import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import body from "./body.ts";
import face from "./face.ts";
import head from "./head.ts";
import toys from "./toys.ts";
import small from "./small/art.ts";
import parrot from "./parrot/art.ts";
import turtle from "./turtle/art.ts";
import type {
  IArt
} from "./types.ts";

/**
 * 将各物种的原画按遮挡关系传给同一个图集打包器。
 * @param kind 要生成的物种。
 * @param rig 图层收集器。
 * @returns {void} 无返回值。
 */
export default function illustrate(kind: IAvatarProps["kind"], rig: IArt): void {
  switch (kind) {
    case "cat":
    case "dog": {
      body(rig);
      head(rig);

      // 碗沿遮住下巴，舌尖和口鼻在碗沿上方，舔食时才能碰到粮粒。
      toys(rig);
      face(rig);

      break;
    }
    case "parrot": {
      parrot(rig);

      break;
    }
    case "turtle": {
      turtle(rig);

      break;
    }
    default: {
      small(kind, rig);
    }
  }
}
