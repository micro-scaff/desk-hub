import type TKind from "@/modules/pets/model/TKind";

import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

function ears(glider: boolean, add: IArt["add"]): void {
  const ear = glider
    ? "M-18 4C-29 -15 -9 -51 19 -53C43 -56 38 -7 17 1Q-4 14 -18 4Z"
    : "M-19 3Q-22 -32 2 -50L1 -44L14 -56L13 -48L20 -53Q26 -17 12 3Z";

  const inside = glider
    ? "M-12 -3C-20 -17 1 -46 19 -46C33 -46 31 -15 13 -5L16 -13Q1 -2 -12 -3"
    : "M-12 -5Q-10 -30 7 -36Q18 -33 9 -6Z";

  for (const id of [
    "L",
    "R"
  ]) {
    const box: TBox = [
      -29,
      -60,
      70,
      76
    ];

    add(`Base_Ear${id}`, box, `<path d="${ear}" fill="url(#base)"/>`);
    add(`Silk${id}`, box, `<path d="${ear}" fill="url(#shade)" stroke="#5b3037" stroke-width="3.2"/>
      <path d="${ear}" transform="scale(.86 .9)" fill="none" stroke="url(#rim)" stroke-width="2.3"/>
      <path d="${inside}" fill="url(#pink)" stroke="#994857" stroke-width="1.6"/>
      <path d="M-14 -5L-13 -17L-6 -12L-4 -20Q0 -17 1 -11L9 -15L6 -8L13 -10L8 -2Z" fill="#fff0dc" opacity=".9"/>
      ${glider ? "<path d=\"M-8 -22Q18 -57 23 -31Q19 -47 -8 -22\" fill=\"#ffe4ca\" opacity=\".76\"/>" : "<path d=\"M-8 -18Q3 -37 9 -29Q4 -31 -8 -18\" fill=\"#ffeac6\"/>"}`);
  }
}

/**
 * 为松鼠绘制尖耳、颊纹和鼓腮，为蜜袋鼯绘制薄耳、纵贯面纹与眼圈。
 * @param anatomy 造型模板。
 * @param rig 图集收集器。
 * @returns {void} 无返回值。
 */
export default function head(anatomy: TKind<"canopy">, rig: IArt): void {
  const glider = anatomy === "sugar-glider";

  const {
    add
  } = rig;

  const box: TBox = [
    -88,
    -67,
    176,
    129
  ];

  const shape = glider
    ? "M-78 -5C-69 -49 -31 -61 0 -59Q47 -60 69 -28Q80 -11 79 7L84 16L78 16L81 22Q63 24 59 31Q37 53 2 54Q-28 55 -57 32Q-66 23 -81 23L-78 17L-84 17L-79 9Z"
    : "M-71 -6Q-65 -50 -17 -54L-20 -58Q-10 -59 -6 -56L4 -63L3 -58Q13 -59 19 -53Q62 -48 71 -7C84 -1 88 15 79 26L84 25Q79 37 64 40L69 41Q39 57 0 52Q-41 57 -69 41L-64 40Q-79 37 -84 25L-79 26Q-89 5 -71 -6Z";

  const cream = glider
    ? "M-75 8C-38 13 -18 -3 -13 -48L-7 -28L0 -37L6 -24L14 -47Q19 8 76 10L69 14L76 15Q23 50 0 51Q-21 52 -74 14L-68 13Z"
    : "M-78 17C-74 10 -58 9 -48 16Q-29 23 -17 12Q1 -2 20 13Q33 25 50 15Q72 8 77 17L72 18L79 21Q68 43 43 43L45 39Q30 51 0 49Q-28 51 -47 39L-43 43Q-71 43 -79 20L-72 19Z";

  ears(glider, add);
  add("Base_Head", box, `<path d="${shape}" fill="url(#base)"/>`);
  add("Ink_Spots", box, `<g fill="url(#ink)"><circle cx="-37" cy="-28" r="12"/><circle cx="-19" cy="-39" r="7"/>
    <circle cx="33" cy="-32" r="10"/><circle cx="50" cy="-20" r="6"/><circle cx="-61" cy="-5" r="5"/></g>`);
  add("Ink_Stripes", box, `<path d="M-10 -51Q0 -52 10 -51Q7 -26 0 -20Q-7 -27 -10 -51M-20 -48Q-24 -13 -34 -44ZM20 -48Q24 -13 34 -44Z
    M-69 -7Q-39 1 -68 0ZM-71 6Q-43 8 -72 13ZM69 -7Q39 1 68 0ZM71 6Q43 8 72 13Z" fill="url(#ink)"/>`);
  add("Ink_Patch", box, `<path d="${glider
    ? "M-70 -13Q-57 -44 -20 -51Q-25 -29 -42 -17L-42 -22L-58 -10L-57 -15Z M70 -13Q57 -44 20 -51Q25 -29 42 -17L42 -22L58 -10L57 -15Z"
    : "M-61 -8Q-52 -42 -21 -46Q-4 -29 -14 -10Q-16 17 -35 18Q-63 17 -61 -8 M24 -45Q51 -40 59 -21Q31 -13 24 -45"}" fill="url(#ink)"/>`);
  add("Cream", box, `<path d="${cream}" fill="url(#cream)"/><path d="M-48 33Q0 50 48 33Q-1 58 -48 33" fill="white" opacity=".72"/>`);

  if (glider) {
    add("Ink_Blaze", box, "<path d=\"M-12 -57Q0 -59 12 -57C14 -40 7 -15 0 -8Q-10 -21 -12 -57Z\" fill=\"url(#ink)\"/>");
  }

  add("Fleece", box, `<path d="${shape}" fill="url(#velvet)" stroke="#60343b" stroke-width="3.1"/>
    <path d="${shape}" fill="none" transform="scale(.96 .94)" stroke="url(#rim)" stroke-width="1.8"/>
    <path d="M-61 -21Q-49 -43 -19 -48L-27 -43L-19 -44Q-35 -34 -42 -30L-39 -35Q-53 -30 -61 -21
      M19 -48Q42 -44 55 -26Q42 -32 39 -37L42 -31Q33 -38 19 -48" fill="#ffefd6" opacity=".58"/>
    ${hairs("crown", shape, box, (x, y) => {
    return Math.atan2(y + 23, x);
  })}`);

  for (const side of [
    "L",
    "R"
  ]) {
    if (glider) {
      add(`Ink_Mask${side}`, [
        -28,
        -49,
        78,
        79
      ], "<path d=\"M-20 3Q-22 -15 -8 -18L0 -21L-3 -23Q12 -23 18 -28Q18 -20 15 -18L24 -21Q20 -12 21 0Q22 19 0 21Q-20 19 -20 3\" fill=\"url(#ink)\"/>");
    }

    add(`Tuft${side}`, [
      44,
      5,
      44,
      35
    ], "<path d=\"M47 14Q58 8 70 13L65 16L78 18L70 21L76 25L66 25L69 30L54 32Q68 25 56 21L61 17Z\" fill=\"#fff6e1\" opacity=\".68\"/>");
  }
}
