import type TKind from "@/modules/pets/species/small/TKind";

import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

interface IEarArt {
  box: TBox;
  edge: string;
  inside: string;
  light: string;
  silk: string;
}

const drawings: Record<TKind, IEarArt> = {
  rabbit: {
    box: [
      -24,
      -98,
      58,
      112
    ],
    edge: "M-15 1 C-16 -20 -27 -79 2 -93 C22 -104 36 -71 24 -33 Q16 -9 6 9Z",
    inside: "M-10 -4 C-13 -34 -13 -77 4 -82 C20 -88 23 -53 14 -31 L3 -3Z",
    light: "M-4 -35 Q-8 -74 8 -77 Q-2 -75 -4 -35 M12 -66 Q17 -58 11 -40 Q14 -57 12 -66",
    silk: "M-13 -15 Q-12 -26 -5 -24 L-8 -34 Q0 -32 3 -22 L7 -28 Q10 -22 7 -15 L14 -18 L8 1 L-8 3Z"
  },
  hamster: {
    box: [
      -29,
      -46,
      60,
      60
    ],
    edge: "M-22 -4 C-36 -44 5 -54 21 -31 C40 -5 6 18 -22 -4Z",
    inside: "M-16 -8 C-24 -38 6 -43 15 -24 Q23 -9 5 1Z",
    light: "M-13 -18 Q-10 -36 5 -30 Q-8 -30 -13 -18 M6 -9 Q15 -19 8 -25 Q19 -18 6 -9",
    silk: "M-17 -8 Q-14 -14 -8 -11 L-9 -17 Q-4 -17 0 -9 L5 -13 L4 0Z"
  },
  "guinea-pig": {
    box: [
      -21,
      -26,
      59,
      64
    ],
    edge: "M-15 -10 C-11 -24 14 -24 26 -10 Q38 1 29 16 Q28 31 16 31 Q6 35 1 24 Q-1 17 -4 6 Q-7 -6 -15 -10Z",
    inside: "M-6 -10 C9 -22 30 -5 25 10 Q23 24 11 25 C5 22 8 1 -6 -10Z",
    light: "M-3 -10 Q15 -14 20 1 Q11 -8 -3 -10 M10 4 L15 9 Q16 5 12 0 Q24 12 12 18Z",
    silk: "M-10 -13 Q-2 -20 11 -17 L6 -16 Q14 -15 18 -11 Q4 -15 -10 -13"
  },
  chinchilla: {
    box: [
      -39,
      -69,
      82,
      87
    ],
    edge: "M-23 6 C-37 -4 -46 -55 -8 -63 C24 -73 47 -36 34 -11 C29 1 13 12 -1 12Z",
    inside: "M-18 3 C-46 -64 19 -73 28 -33 Q32 -4 -1 6Z",
    light: "M-22 -20 C-24 -53 7 -60 20 -38 Q-3 -59 -22 -20 M9 -8 Q24 -19 21 -28 Q26 -16 9 -8",
    silk: "M-24 -4 Q-25 -12 -16 -15 L-19 -21 Q-11 -20 -6 -12 Q-4 -17 -8 -23 Q-1 -21 2 -14 L9 -18 L5 -9 L14 -10 L4 5Z"
  }
};

/**
 * 以耳根为原点绘制长耳、圆耳或折耳。内耳和耳根的软毛随整耳一起回弹。
 * @param kind 小宠物种。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @returns {void} 无返回值。
 */
export default function ears(kind: TKind, {
  add
}:IArt): void {
  const {
    box, edge, inside, light, silk
  } = drawings[kind];

  const cool = kind === "chinchilla";

  for (const side of [
    "L",
    "R"
  ]) {
    add(`Base_Ear${side}`, box, `<path d="${edge}" fill="url(#base)"/>`);
    add(`Silk${side}`, box, `<linearGradient id="inner${side}" x2=".08" y2="1">
      <stop stop-color="${cool ? "#8b677c" : "#cc686c"}"/><stop offset=".56" stop-color="${cool ? "#db939c" : "#fa968b"}"/>
      <stop offset="1" stop-color="#ffcfb0"/></linearGradient>
      <path d="${edge}" fill="url(#shade)" stroke="#61363a" stroke-width="3.1"/>
      <path d="${edge}" transform="scale(.9 .95)" stroke="url(#rim)" stroke-width="2" fill="none"/>
      <path d="${inside}" fill="url(#inner${side})" stroke="#974653" stroke-opacity=".22" stroke-width="1.5"/>
      <path d="${light}" fill="#ffeedb" opacity=".63"/>
      <path d="${silk}" fill="#fff7e4" opacity=".8"/>
      ${hairs(`earMask${side}`, edge, box, x => {
    return 1.68 + x * .02;
  })}`);
  }
}
