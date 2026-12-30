import type TKind from "@/modules/pets/model/TKind";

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

const drawings: Record<TKind<"small">, IEarArt> = {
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
 * @param anatomy 造型模板。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @returns {void} 无返回值。
 */
function ears(anatomy: TKind<"small">, {
  add
}: IArt): void {
  const {
    box, edge, inside, light, silk
  } = drawings[anatomy];

  const cool = anatomy === "chinchilla";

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

const heads: Record<TKind<"small">, string> = {
  rabbit: "M-73 -7 C-72 -44 -46 -57 -14 -56 Q-9 -62 1 -62 L-3 -58 Q9 -61 16 -54 C52 -54 71 -32 73 -9 Q83 2 79 19 L82 17 Q81 26 72 31 L76 31 C57 61 -57 61 -76 31 L-72 31 Q-81 25 -82 17 L-79 19 Q-83 3 -73 -7Z",
  hamster: "M-76 -7 Q-65 -61 -2 -60 C39 -62 67 -47 76 -8 C98 1 96 37 69 44 L73 45 Q62 50 48 49 Q8 57 -48 49 Q-62 50 -73 45 L-69 44 C-96 37 -98 1 -76 -7Z",
  "guinea-pig": "M-80 -5 Q-74 -53 -28 -56 L-31 -59 Q-19 -61 -10 -58 Q4 -65 14 -58 L11 -56 C61 -59 79 -30 80 -7 L86 9 L83 8 Q86 31 70 38 L72 39 Q49 58 -9 55 Q-61 58 -74 36 L-72 37 Q-86 28 -83 6 L-86 9Z",
  chinchilla: "M-73 -5 Q-65 -48 -24 -54 L-27 -58 Q-18 -58 -13 -55 L-4 -62 L-2 -58 Q8 -61 16 -56 L12 -55 Q61 -53 73 -7 L78 1 L75 1 Q79 13 84 17 L77 18 Q80 23 82 25 L74 26 Q70 36 61 38 L64 40 Q38 57 -16 52 Q-50 51 -64 40 L-61 38 Q-71 36 -74 26 L-82 25 L-77 18 L-84 17 L-75 1 L-78 1Z"
};

const patches: Record<TKind<"small">, string> = {
  rabbit: "M-61 -17 Q-49 -46 -22 -45 Q-32 -27 -22 -13 Q-14 7 -27 18 Q-51 25 -61 10 Q-66 3 -61 -17 M28 -48 Q48 -43 62 -23 Q30 -14 28 -48",
  hamster: "M-66 -21 Q-38 -60 0 -56 Q43 -58 66 -19 Q44 -29 32 -11 Q19 -23 11 -20 L7 -15 L0 -27 Q-7 -22 -9 -14 L-15 -22 Q-27 -24 -37 -12 Q-41 -24 -66 -21",
  "guinea-pig": "M-77 -5 Q-65 -47 -24 -52 Q-1 -32 -18 0 C-23 13 -42 24 -52 23 L-49 19 Q-65 24 -78 16Z M17 -53 Q48 -54 65 -31 Q67 -19 56 -16 Q31 -9 21 -20Z",
  chinchilla: "M-65 -15 Q-52 -45 -16 -50 Q-23 -20 -37 -17 L-37 -21 Q-46 -20 -53 -13 L-53 -18Z M16 -50 Q53 -43 65 -15 L52 -17 L53 -13 Q48 -19 37 -21 L37 -17 Q23 -20 16 -50"
};

const cheeks: Record<TKind<"small">, string> = {
  rabbit: "M-68 22 Q-42 29 -21 14 Q0 -1 21 14 Q42 29 68 22 L64 26 L72 24 Q62 46 9 48 Q-57 49 -72 24 L-64 26Z",
  hamster: "M-85 19 Q-78 4 -58 12 L-65 13 Q-36 29 -24 15 Q2 -3 24 15 Q42 26 65 13 L58 12 Q80 5 85 20 Q83 42 54 43 L58 45 Q28 49 1 48 Q-24 50 -58 45 L-54 43 Q-82 41 -85 19",
  "guinea-pig": "M-78 18 Q-57 30 -37 24 L-42 22 Q-24 23 -13 -2 Q-9 -16 -13 -34 L-8 -28 Q-8 -50 -2 -55 Q9 -49 8 -22 L14 -27 Q9 15 42 22 L39 25 Q57 30 78 18 Q68 51 0 52 Q-65 53 -78 18",
  chinchilla: "M-72 7 Q-59 -5 -50 3 L-52 -2 Q-26 24 -13 10 Q-2 -5 14 10 Q27 23 52 -2 L50 3 Q59 -5 72 7 L67 10 L78 14 L66 17 L76 22 L67 24 Q55 47 1 50 Q-55 47 -67 24 L-76 22 L-66 17 L-78 14 L-67 10Z"
};

/**
 * 分离头形、花色、面颊绒毛和高光，鼓腮时保持花纹贴合面部。
 * @param anatomy 造型模板。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @returns {void} 无返回值。
 */
function skull(anatomy: TKind<"small">, {
  add
}: IArt): void {
  const box: TBox = [
    -97,
    -66,
    194,
    127
  ];

  const shape = heads[anatomy];

  add("Base_Head", box, `<path d="${shape}" fill="url(#base)"/>`);
  add("Ink_Patch", box, `<path d="${patches[anatomy]}" fill="url(#ink)"/>`);
  add("Ink_Spots", box, `<g fill="url(#ink)">
    <ellipse cx="-39" cy="-26" rx="15" ry="11" transform="rotate(-26 -39 -26)"/>
    <circle cx="-16" cy="-40" r="7"/>
    <circle cx="40" cy="-26" r="10"/><circle cx="21" cy="-37" r="6"/>
    <circle cx="58" cy="-2" r="7"/><circle cx="-62" cy="5" r="6"/></g>`);
  add("Ink_Stripes", box, `<path d="M-11 -55 Q-1 -57 11 -55 Q7 -24 0 -18 Q-7 -23 -11 -55
    M-35 -48 Q-19 -14 -23 -51Z M23 -51 Q19 -14 35 -48Z M-70 1 Q-43 -5 -70 9Z M70 1 Q43 -5 70 9Z" fill="url(#ink)"/>`);
  add("Mask", box, `<path d="${cheeks[anatomy]}" fill="url(#cream)"/>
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

/**
 * 豚鼠的耳朵垂在额头前方，其他小宠的耳根由额头遮挡。
 * @param anatomy 造型模板。
 * @param rig 图层收集器。
 * @returns {void} 无返回值。
 */
export default function head(anatomy: TKind<"small">, rig: IArt): void {
  if (anatomy !== "guinea-pig") {
    ears(anatomy, rig);
  }

  skull(anatomy, rig);

  if (anatomy === "guinea-pig") {
    ears(anatomy, rig);
  }
}
