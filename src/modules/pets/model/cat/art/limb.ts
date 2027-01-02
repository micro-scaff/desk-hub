/** 完整四肢贴图上的各个连续区间，统一采用局部网格坐标。 */
import type TBox from "../../../scripts/art/types/TBox";

/**
 * 在相同的柔性皮肤网格中为近远四条腿分配不同动作。
 * @param add 绑定图集区域的函数。
 * @param leg 肢体编号。
 * @returns {void} 无返回值。
 */
export default function limb(add: (id: string, key: string, region?: TBox, local?: boolean) => void, leg: "HL" | "HR" | "FL" | "FR"): void {
  const key = leg[0] === "F" ? "arm" : "thigh";

  const upper: TBox = [
    0,
    0,
    1,
    .45
  ];

  add(`${leg}Upper`, key, upper, true);
  add(`${leg}Ink`, `${key}Ink`, upper, true);
  add(`${leg}Lower`, key, [
    0,
    .45,
    1,
    .25
  ], true);
  add(`${leg}Sock`, key, [
    0,
    .7,
    1,
    .1
  ], true);
  add(`${leg}Paw`, key, [
    0,
    .8,
    1,
    .2
  ], true);
  add(`${leg}Pad`, "pad");
}
