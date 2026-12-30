import swatches from "./swatches";
import type IAvatarProps from "../IAvatarProps";
import type ICoat from "../types/ICoat";

const palettes = [
  [
    "#ffebc8",
    "#da864e",
    "#6a462f",
    "#b56860"
  ],
  [
    "#f6cb95",
    "#a8572f",
    "#79402e",
    "#482d30"
  ],
  [
    "#c4cbda",
    "#79859c",
    "#34565a",
    "#905d6f"
  ],
  [
    "#ffbc70",
    "#bc5318",
    "#117762",
    "#ef8b84"
  ]
];

/**
 * 按身份生成可独立编辑的初始款式，图案算法与种子随参数一起保存。
 * @param kind 物种标识。
 * @param index 预设索引。
 * @returns 第一版外观参数。
 */
export default function preset(kind: IAvatarProps["kind"], index = kind === "cat" ? 3 : (kind === "dog" ? 1 : 0)): ICoat {
  if (kind !== "cat" && kind !== "dog") {
    const variants = swatches[kind];

    return {
      ...(variants[index] ?? variants[0])
    };
  }

  const [
    base,
    ink,
    eyes,
    nose
  ] = palettes[index] ?? palettes[0];

  return {
    generator: 1,
    seed: 37,
    base,
    ink,
    eyes,
    nose,
    chest: "#fff8ed",
    belly: "#fff1de",
    paws: "#fffaf2",
    tip: "#fff5de",
    pattern: kind === "cat" ? "stripes" : "patch",
    fluffy: index !== 2,
    intensity: 68
  };
}
