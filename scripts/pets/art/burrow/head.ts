import type {
  IArt,
  TBox
} from "../types.ts";
import fur from "../fur.ts";
import eyes from "../eyes.ts";

/**
 * 绘制刺猬心形脸颊、前突的鼻尖和水豚宽厚的吻部。
 * @param rig 图层记录器。
 * @param spiny 是否为刺猬。
 * @returns {void} 无返回值。
 */
export default function head(rig: IArt, spiny: boolean): void {
  const {
    add
  } = rig;

  for (const side of [
    "L",
    "R"
  ]) {
    const ear = "M-14 2 C-21 -13 -12 -25 2 -24 C16 -23 22 -9 13 6 Q0 19 -14 2";

    const area: TBox = [
      -21,
      -28,
      42,
      44
    ];

    add(`Base_Ear${side}`, area, `<path d="${ear}" fill="url(#base)"/>`);
    add(`Ear${side}`, area, `<path d="${ear}" stroke="#5d3135" stroke-width="2.8" fill="url(#shade)"/>
      <ellipse cy="-5" rx="10" ry="12" fill="${spiny ? "url(#pink)" : "#6a3830"}"/>
      <path d="M-14 -7 Q-10 -25 6 -20 Q-8 -19 -14 -7 M-7 -3 Q-6 -14 3 -12 Q-4 -11 -7 -3" fill="#fff4cb" opacity=".7"/>`);
  }

  const box: TBox = [
    -84,
    -76,
    168,
    142
  ];

  const skull = spiny ? "M-71 2 Q-70 -57 -5 -57 Q47 -66 69 -12 Q90 39 29 51 Q0 63 -40 50 Q-84 38 -71 2" : "M-71 -1 C-64 -44 -48 -67 -1 -66 Q54 -67 67 -17 L77 15 C88 64 41 58 1 60 C-54 61 -91 54 -75 10Z";

  const bib = spiny ? "M0 -21 C-24 -64 -65 -27 -71 4 Q-79 34 -42 46 Q-6 62 30 50 Q83 40 71 -5 C61 -35 22 -61 0 -21" : "M-71 17 C-52 33 -30 18 -10 30 Q30 12 74 15 Q89 61 5 59 Q-82 64 -71 17";

  add("Base_Head", box, `<path d="${skull}" fill="url(#base)"/>`);
  add("Chest_Mask", box, `<path d="${bib}" fill="url(#chest)"/>`);
  const patch = spiny ? "M-23 0 Q-8 -10 -5 -1 Q-4 7 -16 6Z M13 -4 Q22 -9 27 1 Q21 8 14 5Z" : "M-44 -3 Q-38 -21 -20 -11 Q-4 7 -22 10 Q-38 12 -44 -3";

  add("Ink_Patch", box, `<path transform="translate(0 -31)" fill="url(#ink)" d="${patch}"/>`);
  add("Ink_Stripes", box, "<path fill=\"url(#ink)\" d=\"M-25 -41 Q-10 -49 -16 -28Z M-6 -49 Q3 -52 7 -48 L1 -28Z M16 -27 Q12 -47 25 -41Z\"/>");
  add("Ink_Spots", box, "<g fill=\"url(#ink)\"><ellipse rx=\"7\" ry=\"6\" cy=\"-35\" cx=\"-16\"/><ellipse rx=\"4\" ry=\"4\" cx=\"2\" cy=\"-43\"/><ellipse rx=\"5\" ry=\"8\" cx=\"19\" cy=\"-35\"/></g>");
  add("HeadLight", box, `<path d="${skull}" fill="url(#shade)" stroke="#5b3134" stroke-width="3"/>
    <path d="M-58 -20 Q-48 -50 -14 -52 Q-41 -46 -58 -20 M-38 -36 Q-30 -43 -25 -42 Q-38 -35 -38 -36" fill="#fff7cf" opacity=".75"/>
    ${fur("faceFur", skull, box, (x, y) => {
    return Math.atan2(12 + y, x * .58);
  })}`);
  add("Base_Cowlick", [
    -18,
    -13,
    36,
    17
  ], "<path d=\"M-16 3 Q-7 -9 -2 -8 L-4 -4 Q5 -12 14 -9 L7 -4 L15 1\" stroke=\"#653538\" stroke-width=\"2.4\" fill=\"url(#base)\"/>");
  add("Cheeks", box, "<ellipse cx=\"-51\" cy=\"20\" rx=\"20\" ry=\"11\" fill=\"url(#blush)\"/><ellipse cx=\"51\" cy=\"20\" rx=\"20\" ry=\"11\" fill=\"url(#blush)\"/>");
  eyes(rig);
  const muzzle = spiny ? "M-24 1 Q-17 -12 0 -12 Q19 -12 24 1 Q15 28 0 25 Q-18 23 -24 1" : "M-38 3 Q-38 -20 -10 -17 L11 -17 Q39 -18 38 6 Q42 30 0 29 Q-43 30 -38 3";

  const area: TBox = [
    -44,
    -24,
    88,
    58
  ];

  add(spiny ? "Chest_Snout" : "Tip_Snout", area, `<path d="${muzzle}" fill="url(#${spiny ? "chest" : "tip"})"/>`);
  add("Muzzle", area, `<path d="${muzzle}" fill="url(#shade)" stroke="#643335" stroke-opacity="${spiny ? .12 : .6}" stroke-width="1.7"/>
    <path d="M-12 12 Q0 21 12 12 M0 4V16" stroke="#4f252e" fill="none" stroke-width="2.5"/>
    <g fill="#53242b" fill-opacity=".55"><circle cx="-16" cy="4" r="1.1"/><circle cx="-20" cy="8" r="1"/><circle cx="16" cy="4" r="1.1"/><circle cx="20" cy="8" r="1"/></g>`);
  add("Mouth", [
    -11,
    -3,
    22,
    18
  ], "<path d=\"M-9 0 Q-7 14 0 13 Q8 12 9 0Z\" fill=\"#692737\"/><path d=\"M-6 6 Q0 2 6 6 Q0 17 -6 6\" fill=\"#fa8d85\"/>");
  const nose = spiny ? "M-11 -3 Q-10 -9 0 -9 Q12 -9 11 -1 Q10 7 0 8 Q-12 7 -11 -3" : "M-24 -5 Q-14 -8 -10 1 Q-10 6 -16 3 Q-25 2 -24 -5 M24 -5 Q14 -8 10 1 Q10 6 16 3 Q25 2 24 -5";

  add("Nose_Button", area, `<path d="${nose}" fill="url(#nose)"/>`);
  add("NoseLight", area, `<path d="${nose}" stroke="#422231" stroke-width="2" fill="url(#velvet)"/><ellipse cx="${spiny ? -3 : -18}" cy="-4" rx="3.9" ry="1.9" fill="white" opacity=".82"/>`);
}
