import type TKind from "@/modules/pets/species/small/TKind";

import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

const heads: Record<TKind, string> = {
  rabbit: "M-73 -7 C-72 -44 -46 -57 -14 -56 Q-9 -62 1 -62 L-3 -58 Q9 -61 16 -54 C52 -54 71 -32 73 -9 Q83 2 79 19 L82 17 Q81 26 72 31 L76 31 C57 61 -57 61 -76 31 L-72 31 Q-81 25 -82 17 L-79 19 Q-83 3 -73 -7Z",
  hamster: "M-76 -7 Q-65 -61 -2 -60 C39 -62 67 -47 76 -8 C98 1 96 37 69 44 L73 45 Q62 50 48 49 Q8 57 -48 49 Q-62 50 -73 45 L-69 44 C-96 37 -98 1 -76 -7Z",
  "guinea-pig": "M-80 -5 Q-74 -53 -28 -56 L-31 -59 Q-19 -61 -10 -58 Q4 -65 14 -58 L11 -56 C61 -59 79 -30 80 -7 L86 9 L83 8 Q86 31 70 38 L72 39 Q49 58 -9 55 Q-61 58 -74 36 L-72 37 Q-86 28 -83 6 L-86 9Z",
  chinchilla: "M-73 -5 Q-65 -48 -24 -54 L-27 -58 Q-18 -58 -13 -55 L-4 -62 L-2 -58 Q8 -61 16 -56 L12 -55 Q61 -53 73 -7 L78 1 L75 1 Q79 13 84 17 L77 18 Q80 23 82 25 L74 26 Q70 36 61 38 L64 40 Q38 57 -16 52 Q-50 51 -64 40 L-61 38 Q-71 36 -74 26 L-82 25 L-77 18 L-84 17 L-75 1 L-78 1Z"
};

const patches: Record<TKind, string> = {
  rabbit: "M-61 -17 Q-49 -46 -22 -45 Q-32 -27 -22 -13 Q-14 7 -27 18 Q-51 25 -61 10 Q-66 3 -61 -17 M28 -48 Q48 -43 62 -23 Q30 -14 28 -48",
  hamster: "M-66 -21 Q-38 -60 0 -56 Q43 -58 66 -19 Q44 -29 32 -11 Q19 -23 11 -20 L7 -15 L0 -27 Q-7 -22 -9 -14 L-15 -22 Q-27 -24 -37 -12 Q-41 -24 -66 -21",
  "guinea-pig": "M-77 -5 Q-65 -47 -24 -52 Q-1 -32 -18 0 C-23 13 -42 24 -52 23 L-49 19 Q-65 24 -78 16Z M17 -53 Q48 -54 65 -31 Q67 -19 56 -16 Q31 -9 21 -20Z",
  chinchilla: "M-65 -15 Q-52 -45 -16 -50 Q-23 -20 -37 -17 L-37 -21 Q-46 -20 -53 -13 L-53 -18Z M16 -50 Q53 -43 65 -15 L52 -17 L53 -13 Q48 -19 37 -21 L37 -17 Q23 -20 16 -50"
};

const cheeks: Record<TKind, string> = {
  rabbit: "M-68 22 Q-42 29 -21 14 Q0 -1 21 14 Q42 29 68 22 L64 26 L72 24 Q62 46 9 48 Q-57 49 -72 24 L-64 26Z",
  hamster: "M-85 19 Q-78 4 -58 12 L-65 13 Q-36 29 -24 15 Q2 -3 24 15 Q42 26 65 13 L58 12 Q80 5 85 20 Q83 42 54 43 L58 45 Q28 49 1 48 Q-24 50 -58 45 L-54 43 Q-82 41 -85 19",
  "guinea-pig": "M-78 18 Q-57 30 -37 24 L-42 22 Q-24 23 -13 -2 Q-9 -16 -13 -34 L-8 -28 Q-8 -50 -2 -55 Q9 -49 8 -22 L14 -27 Q9 15 42 22 L39 25 Q57 30 78 18 Q68 51 0 52 Q-65 53 -78 18",
  chinchilla: "M-72 7 Q-59 -5 -50 3 L-52 -2 Q-26 24 -13 10 Q-2 -5 14 10 Q27 23 52 -2 L50 3 Q59 -5 72 7 L67 10 L78 14 L66 17 L76 22 L67 24 Q55 47 1 50 Q-55 47 -67 24 L-76 22 L-66 17 L-78 14 L-67 10Z"
};

/**
 * 分离头形、花色、面颊绒毛和高光，鼓腮时保持花纹贴合面部。
 * @param kind 小宠物种。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @returns {void} 无返回值。
 */
export default function head(kind: TKind, {
  add
}:IArt): void {
  const box: TBox = [
    -97,
    -66,
    194,
    127
  ];

  const shape = heads[kind];

  add("Base_Head", box, `<path d="${shape}" fill="url(#base)"/>`);
  add("Ink_Patch", box, `<path d="${patches[kind]}" fill="url(#ink)"/>`);
  add("Ink_Spots", box, `<g fill="url(#ink)">
    <ellipse cx="-39" cy="-26" rx="15" ry="11" transform="rotate(-26 -39 -26)"/>
    <circle cx="-16" cy="-40" r="7"/>
    <circle cx="40" cy="-26" r="10"/><circle cx="21" cy="-37" r="6"/>
    <circle cx="58" cy="-2" r="7"/><circle cx="-62" cy="5" r="6"/></g>`);
  add("Ink_Stripes", box, `<path d="M-11 -55 Q-1 -57 11 -55 Q7 -24 0 -18 Q-7 -23 -11 -55
    M-35 -48 Q-19 -14 -23 -51Z M23 -51 Q19 -14 35 -48Z M-70 1 Q-43 -5 -70 9Z M70 1 Q43 -5 70 9Z" fill="url(#ink)"/>`);
  add("Mask", box, `<path d="${cheeks[kind]}" fill="url(#cream)"/>
    <path d="M-48 35 Q-26 44 -13 42 L-17 40 Q2 45 13 42 Q33 43 47 35 Q29 47 1 47 Q-27 47 -48 35" fill="white" opacity=".64"/>`);
  add("Fleece", box, `<path d="${shape}" stroke="#60343a" stroke-width="3.2" fill="url(#velvet)"/>
     <path d="${shape}" fill="none" stroke="url(#rim)" stroke-width="1.9" transform="scale(.962 .94)"/>
     <path d="M-62 -16 Q-52 -42 -18 -48 L-26 -42 L-17 -44 Q-39 -36 -44 -28 L-42 -34 Q-57 -27 -62 -16
     M17 -47 Q40 -46 55 -26 Q47 -34 38 -36 L43 -30 Q32 -39 17 -47" fill="#fff6dc" opacity=".54"/>
     ${hairs("plush", shape, box, (x, y) => {
    return Math.atan2(y + 29, x * .77);
  })}`);

  for (const side of [
    "L",
    "R"
  ]) {
    add(`Tuft${side}`, [
      48,
      3,
      42,
      36
    ], "<path d=\"M55 11 Q64 7 75 12 L69 14 L82 19 L74 21 L80 26 L65 26 L73 30 L51 35 Q60 30 61 24 L53 22 Q63 20 67 15Z\" fill=\"#fff7e8\" opacity=\".64\"/>");
  }
}
