import {
  Color,
  Float32BufferAttribute,
  MathUtils
} from "three";

import type preset from "../config/preset";
import type Part from "./Part";

interface IHead {
  highlights: ReturnType<Part["oval"]>[];
  eyes: Part[];
  ears: Part[];
}

/**
 * 创建圆润头部，斑纹使用球面的局部顶点色，跟随头部转动。
 * @param head 头部关节。
 * @param model 材质和毛发参数。
 * @param cat 猫耳或狗耳。
 * @returns 动作驱动使用的眼睑、耳朵关节。
 */
export default function buildHead(head: Part, model: ReturnType<typeof preset>, cat: boolean): IHead {
  const face = head.oval("#ffffff", [
    0,
    0,
    0
  ], [
    1.39,
    1.09,
    1.12
  ], 96);

  const points = face.geometry.getAttribute("position");

  const colors: number[] = [];

  const base = new Color(model.base);

  const ink = new Color(model.ink);

  const tint = new Color();

  for (let i = 0; i < points.count; i++) {
    const x = Math.abs(points.getX(i));

    const y = points.getY(i);

    const stripe = Math.max(Math.min(0.096 - x, y - 0.48), Math.min(0.08 - Math.abs(x - 0.32), y - 0.56));

    const edge = cat ? stripe : y - 0.4 + x * 0.7;

    const mix = model.pattern ? MathUtils.smoothstep(edge, -0.06, 0.06) : 0;

    colors.push(...tint.lerpColors(base, ink, mix));
  }

  face.geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  face.material.vertexColors = true;

  const highlights: IHead["highlights"] = [];

  const eyes: Part[] = [];

  const ears: Part[] = [];

  for (const side of [
    -1,
    1
  ]) {
    const ear = head.joint(0.86 * side, 0.62, 0);

    ears.push(ear);

    if (cat) {
      ear.oval(model.base, [
        0,
        0.2,
        0
      ], [
        0.41,
        0.66,
        0.32
      ]);
      ear.oval(model.ears, [
        0,
        0.28,
        0.13
      ], [
        0.28,
        0.47,
        0.23
      ]);
    } else {
      ear.oval(model.ears, [
        0.25 * side,
        -0.54,
        0.18
      ], [
        0.45,
        0.88,
        0.56
      ]);
    }

    const eye = head.joint(0.56 * side, -0.055, 1.019);

    eyes.push(eye);
    eye.rotation.y = side * 0.33;
    eye.oval(model.eyes, [
      0,
      0,
      0
    ], [
      0.144,
      0.188,
      0.087
    ]);
    highlights.push(eye.oval("#ffffff", [
      -0.035,
      0.06,
      0.078
    ], [
      0.048,
      0.048,
      0.03
    ], 16));
    head.oval("#ff9896", [
      side * 0.77,
      -0.28,
      0.87
    ], [
      0.18,
      0.08,
      0.048
    ]).rotation.y = side * 0.5;

    head.oval(model.chest, [
      side * 0.16,
      -0.31,
      1.04
    ], [
      0.25,
      0.19,
      0.12
    ]);
    head.curve("#603b32", 0.022, [
      [
        0,
        -0.29,
        1.154
      ],
      [
        0.115 * side,
        -0.37,
        1.16
      ],
      [
        0.21 * side,
        -0.33,
        1.166
      ]
    ]);

    if (model.fluffy) {
      head.oval(model.base, [
        side * 1.09,
        -0.33,
        0.19
      ], [
        0.32,
        0.23,
        0.33
      ]).rotation.z = -side * 0.44;
    }
  }

  const width = cat ? 0.118 : 0.174;

  head.oval(model.nose, [
    0,
    -0.224,
    1.153
  ], [
    width,
    0.086,
    0.072
  ]);

  return {
    highlights,
    eyes,
    ears
  };
}
