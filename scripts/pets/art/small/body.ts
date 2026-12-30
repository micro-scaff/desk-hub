import type TKind from "@/modules/pets/species/small/TKind";

import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

const torsos: Record<TKind, string> = {
  rabbit: "M-57 4 Q-56 -48 -8 -53 C37 -54 58 -27 57 6 Q61 52 0 52 Q-59 54 -57 4Z",
  hamster: "M-69 3 C-75 -75 72 -74 69 3 Q70 50 0 53 Q-70 52 -69 3Z",
  "guinea-pig": "M-75 5 C-74 -38 -52 -51 0 -49 C49 -48 75 -36 75 5 Q78 50 0 51 Q-75 53 -75 5Z",
  chinchilla: "M-60 8 Q-57 -48 0 -58 Q51 -52 60 8 Q64 55 0 54 Q-65 56 -60 8Z"
};

/**
 * 身体与胸腹分区上色，浅色绒毛和肩背花纹共用躯干的运动网格。
 * @param kind 小宠物种。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @returns {void} 无返回值。
 */
export default function body(kind: TKind, {
  add
}:IArt): void {
  const box: TBox = [
    -81,
    -62,
    162,
    121
  ];

  const d = torsos[kind];

  add("Base_Body", box, `<path d="${d}" fill="url(#base)"/>`);
  add("Ink_BackPatch", box, "<path d=\"M-49 -14 Q-38 -43 -8 -44 Q31 -44 44 -23 Q30 -4 13 -9 Q-12 -14 -18 4 Q-28 21 -49 6Z\" fill=\"url(#ink)\"/>");
  add("Ink_BackStripes", box, "<path d=\"M-41 -24 Q-26 22 -29 -35Z M-27 -36 Q-18 17 -9 -44Z M-5 -44 Q7 6 16 -42Z\" fill=\"url(#ink)\"/>");
  add("Ink_BackSpots", box, "<g fill=\"url(#ink)\"><circle cx=\"-36\" cy=\"-10\" r=\"14\"/><circle cx=\"-13\" cy=\"-22\" r=\"9\"/><circle cx=\"-12\" cy=\"-3\" r=\"5\"/></g>");
  add("Belly_Body", box, "<path d=\"M-44 21 Q-41 -9 -13 -8 L-5 -10 Q30 -14 41 10 Q49 25 34 39 Q24 50 -1 50 Q-39 49 -44 21Z\" fill=\"url(#belly)\"/>");
  add("BodyLight", box, `<path d="${d}" stroke="#64383b" stroke-width="3.1" fill="url(#shade)"/>
    <path d="${d}" fill="url(#velvet)" opacity=".55"/>
    <path d="M-46 -14 Q-33 -42 -4 -45 Q-25 -40 -32 -27 L-30 -33Z M-33 26 Q-18 39 6 38 L1 41 Q25 40 33 29 Q21 46 -1 45 Q-29 42 -33 26" fill="#fff6dc" opacity=".65"/>
    ${hairs("body", d, box, x => {
    return 1.58 - .018 * x;
  })}`);
  const bib = kind === "chinchilla" || kind === "rabbit"
    ? "M-36 -22 C-36 -40 34 -42 36 -22 L33 -8 L38 -10 Q36 0 28 2 L32 4 Q30 10 21 12 L24 15 Q5 17 0 24 Q-9 17 -23 15 L-19 11 Q-30 8 -33 1 L-27 2 Q-38 -5 -36 -22Z"
    : "M-33 -16 Q-1 -46 33 -17 Q38 18 1 19 Q-33 18 -33 -16";

  const bibBox: TBox = [
    -42,
    -40,
    84,
    70
  ];

  add("Chest_Bib", bibBox, `<path d="${bib}" fill="url(#chest)"/>`);
  add("Ruff", bibBox, `<path d="${bib}" fill="url(#ruff)"/>
    <path d="M-26 -5 Q-10 4 0 1 Q14 3 29 -7 Q22 3 13 4 L16 2 Q11 7 0 7 L-6 5 L-3 7 Q-20 6 -26 -5
    M-18 7 Q-6 13 16 7 Q8 17 -8 13 L-5 12Z" fill="white" opacity=".8"/>`);
}
