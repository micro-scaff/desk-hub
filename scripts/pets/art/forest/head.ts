import type TKind from "@/modules/pets/model/TKind";

import fur from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

const outline: Record<TKind<"forest">, string> = {
  fox: "M-72 -5 Q-68 -57 -17 -60 L-23 -64 Q-12 -67 -4 -62 L1 -70 L5 -64 Q18 -68 22 -61 L18 -60 Q67 -55 72 -5 Q79 8 93 9 L83 14 L95 19 Q87 25 76 25 L83 30 Q66 39 51 39 L57 42 Q24 49 4 59 Q0 61 -4 59 Q-24 49 -57 42 L-51 39 Q-66 39 -83 30 L-76 25 Q-87 25 -95 19 L-83 14 L-93 9 Q-79 8 -72 -5Z",
  ferret: "M-72 -5 C-66 -40 -39 -53 -4 -52 L-9 -56 Q1 -57 9 -53 L14 -56 L16 -51 Q58 -48 72 -6 Q87 6 81 23 L84 21 Q77 39 53 39 Q29 44 11 50 Q0 54 -11 50 Q-29 44 -53 39 Q-77 39 -84 21 L-81 23 Q-87 6 -72 -5Z",
  "red-panda": "M-82 -2 Q-76 -58 -23 -61 L-27 -66 L-9 -63 L-1 -68 L0 -65 Q11 -69 18 -62 Q76 -58 82 -2 L93 11 L87 10 L93 24 L85 23 L89 31 L77 34 L80 38 Q68 47 52 46 L58 50 Q0 65 -58 50 L-52 46 Q-68 47 -80 38 L-77 34 L-89 31 L-85 23 L-93 24 L-87 10 L-93 11Z"
};

const cheeks: Record<TKind<"forest">, string> = {
  fox: "M0 52 Q-37 42 -54 38 L-48 36 Q-72 34 -77 29 L-70 28 Q-82 23 -89 20 L-77 14 L-85 12 Q-52 -1 -36 9 Q-19 14 0 37Z",
  ferret: "M0 48 Q-40 40 -59 34 Q-76 31 -76 19 L-78 20 Q-75 -8 -57 -23 Q-36 -39 -12 -14 L-15 -22 Q0 -16 0 -6Z",
  "red-panda": "M0 49 Q-44 55 -61 39 L-56 37 Q-72 38 -82 28 L-76 28 L-86 18 L-79 18 L-86 11 Q-64 4 -70 -20 L-64 -16 Q-56 -8 -58 5 Q-58 34 -33 29 Q-18 28 -10 0 Q0 -7 0 4Z"
};

const ear: Record<TKind<"forest">, string> = {
  fox: "M-25 7 Q-35 -26 7 -71 Q15 -80 20 -65 Q34 -17 19 12Z",
  ferret: "M-23 3 C-44 -54 36 -57 28 -13 Q24 6 11 10Z",
  "red-panda": "M-34 0 Q-30 -41 7 -55 Q28 -64 32 -32 Q37 -6 18 15Z"
};

const inner: Record<TKind<"forest">, string> = {
  fox: "M-17 -10 Q-12 -38 10 -57 Q24 -19 10 -3Z",
  ferret: "M-17 -5 C-28 -43 23 -45 20 -14 L12 0Z",
  "red-panda": "M-18 -9 Q-8 -39 11 -41 Q28 -19 14 -5Z"
};

/**
 * 为每种动物绘制自有头骨轮廓、耳蜗、侧颊绒毛以及独立花纹。
 * @param anatomy 造型模板。
 * @param rig 图层收集器。
 * @param rig.add 按顺序登记图层。
 * @returns {void} 无返回值。
 */
export default function head(anatomy: TKind<"forest">, {
  add
}: IArt): void {
  const box: TBox = [
    -100,
    -74,
    200,
    140
  ];

  const panda = anatomy === "red-panda";

  const fox = anatomy === "fox";

  const d = outline[anatomy];

  const sides = [
    -1,
    1
  ];

  for (const side of [
    "L",
    "R"
  ]) {
    const bounds: TBox = [
      -39,
      -80,
      78,
      99
    ];

    add(`Base_Ear${side}`, bounds, `<path d="${ear[anatomy]}" fill="url(#base)"/>`);
    add(`EarLight${side}`, bounds, `<path d="${ear[anatomy]}" stroke="#5c3136" stroke-width="3.2" fill="url(#shade)"/>
    ${fox ? "<path d=\"M-15 -41 Q-9 -51 7 -70 Q15 -78 20 -65 L24 -46 Q16 -55 4 -49 L7 -55Z\" fill=\"#5c3434\"/>" : ""}
    <path d="${ear[anatomy]}" fill="url(#cream)" transform="translate(0 -2) scale(.91 .87)" opacity="${panda ? 1 : .8}"/>
    <path d="${inner[anatomy]}" fill="${panda ? "#613a3c" : "url(#pink)"}" stroke="#913d3a" stroke-width="1.2"/>
    <path d="M-15 -3 Q-13 -16 -2 -25 L-4 -17 L7 -25 L5 -14 L14 -18 L10 2Z" fill="#ffefda"/>
    <path d="${ear[anatomy]}" fill="none" stroke="#fff0ce" transform="scale(.93 .94)" stroke-width="1.7"/>`);
  }

  add("Base_Head", box, `<path d="${d}" fill="url(#base)"/>`);
  add("Ink_Patch", box, "<path d=\"M-61 -17 Q-53 -43 -26 -48 Q-17 -39 -21 -15 Q-29 4 -48 3 L-44 0 Q-61 0 -61 -17 M14 -46 Q36 -48 51 -30 Q26 -17 14 -46\" fill=\"url(#ink)\"/>");
  add("Ink_Stripes", box, "<path d=\"M-10 -49 Q1 -52 10 -49 Q5 -34 0 -21 Q-8 -36 -10 -49 M-39 -40 Q-21 -22 -24 -45Z M39 -40 Q21 -22 24 -45Z M-64 3 Q-41 12 -62 13Z M64 3 Q41 12 62 13Z\" fill=\"url(#ink)\"/>");
  add("Ink_Spots", box, "<g fill=\"url(#ink)\"><circle cx=\"-29\" cy=\"-32\" r=\"10\"/><circle cx=\"-13\" cy=\"-40\" r=\"6\"/><circle cx=\"-47\" cy=\"-22\" r=\"5\"/><circle cx=\"33\" cy=\"-30\" r=\"12\"/><circle cx=\"12\" cy=\"-22\" r=\"5\"/><circle cx=\"51\" cy=\"-13\" r=\"6\"/></g>");
  add("Chest_Mask", box, sides.map(s => {
    return `<g transform="scale(${s} 1)"><path d="${cheeks[anatomy]}" fill="url(#chest)"/>${panda ? "<path d=\"M-53 -19 Q-52 -33 -39 -34 L-41 -37 C-29 -37 -19 -33 -21 -25 Q-25 -20 -35 -20 L-29 -19 Q-40 -15 -53 -19\" fill=\"url(#chest)\"/>" : ""}</g>`;
  }).join(""));
  add("Fleece", box, `<path d="${d}" stroke="#5a3138" stroke-width="3.1" fill="url(#velvet)"/>
  <path d="${d}" fill="none" stroke="url(#rim)" stroke-width="1.9" transform="scale(.963 .94)"/>
  <path d="M-58 -19 Q-45 -42 -20 -44 L-26 -38 L-15 -41 L-40 -28 L-37 -33 Q-49 -29 -58 -19 M25 -42 Q43 -39 55 -26 L42 -33 L46 -26Z" fill="#fff6dc" opacity=".5"/>
  ${fur("plush", d, box, (x, y) => {
    return Math.atan2(y + 33, x);
  })}`);
}
