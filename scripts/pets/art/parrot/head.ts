import eyes from "../eyes.ts";
import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

/**
 * 绘制头顶冠羽、黄面罩、耳羽、眼睛和分开开合的上下喙。
 * @param rig 鹦鹉图集。
 * @returns {void} 无返回值。
 */
export default function head(rig: IArt): void {
  const {
    add
  } = rig;

  const crest = "M-21 4 Q-35 -4 -40 -18 Q-28 -18 -15 -11 Q-21 -26 -33 -31 Q-6 -32 4 -12 Q7 -23 17 -25 Q13 -16 18 3Z";

  const plume: TBox = [
    -44,
    -35,
    66,
    46
  ];

  add("Base_Crown", plume, `<path d="${crest}" fill="url(#base)"/>`);
  add("CrownShine", plume, `<path d="${crest}" fill="url(#shade)" stroke="#513830" stroke-width="2.8"/>
    <path d="M-24 -28 Q-7 -25 -3 -14 L-9 -18 L-8 -15 Q-13 -24 -24 -28 M-35 -15 L-20 -10 L-26 -8Z" fill="#fff7b2" opacity=".77"/>
    <path d="M-9 -5 Q-14 -16 -18 -19 Q-12 -17 -4 -6 M6 -4 Q4 -13 13 -20 Q8 -12 10 -8" opacity=".3" fill="#2f6752"/>`);
  const box: TBox = [
    -81,
    -73,
    162,
    140
  ];

  const skull = "M-73 6 C-75 -35 -51 -66 -5 -67 C47 -68 72 -39 73 3 Q74 9 77 13 L73 13 Q74 19 76 21 L72 21 C63 51 29 61 0 61 C-35 61 -63 49 -72 22 L-76 23 L-73 15 L-77 15Z";

  add("Base_Head", box, `<path d="${skull}" fill="url(#base)"/>`);
  const markings = {
    Stripes: "M-64 -21 Q-55 -44 -37 -47 Q-49 -39 -43 -33 Q-53 -34 -64 -21 M-47 -52 Q-33 -61 -18 -61 L-30 -53 Q-35 -55 -47 -52 M-70 0 Q-65 -22 -53 -22 Q-57 -18 -58 -12 Q-64 -13 -70 0",
    Spots: "M-55 -25 a7 8 0 1 0 .1 0 M-43 -46 a5 5 0 1 0 .1 0 M-29 -55 a3 3 0 1 0 .1 0 M-64 -8 a4 6 0 1 0 .1 0",
    Patch: "M-70 0 Q-66 -49 -19 -59 Q-19 -42 -43 -27 L-36 -26 Q-60 -9 -67 10Z"
  };

  for (const [
    type,
    d
  ] of Object.entries(markings)) {
    add(`Ink_Cap${type}`, [
      -75,
      -65,
      150,
      81
    ], `<path d="${d}" fill="url(#ink)"/><path d="${d}" transform="scale(-1 1)" fill="url(#ink)"/>`);
  }

  const mask = "M-61 10 C-63 -29 -33 -49 -9 -40 L-13 -45 Q-4 -43 0 -36 Q6 -43 17 -45 L12 -40 C44 -48 63 -21 61 11 Q61 45 26 50 L31 52 Q19 57 7 55 L0 59 L-8 55 Q-19 58 -30 52 L-25 50 Q-60 44 -61 10";

  add("Chest_Mask", [
    -67,
    -50,
    134,
    114
  ], `<path d="${mask}" fill="url(#chest)"/>`);
  add("Plumage", box, `<path d="${skull}" fill="url(#velvet)" stroke="#543534" stroke-width="3.4"/>
    <path d="M-66 -14 C-58 -52 -25 -65 4 -62 Q54 -61 66 -21" stroke="url(#rim)" stroke-width="2.4" fill="none"/>
    <path d="M-49 -40 Q-35 -58 -7 -59 L-19 -55 L-15 -54 Q-32 -54 -49 -40 M-12 -55 L-3 -57 L-8 -54 M45 -43 Q53 -40 57 -30 L49 -37Z" fill="#fff9b6" opacity=".63"/>
    <path d="M-46 34 Q-25 51 -1 38 Q29 50 48 32 Q38 47 14 52 L23 47 Q-4 60 -32 45 L-30 48Z" fill="url(#cream)" opacity=".62"/>
    ${hairs("capFuzz", skull, box, (x, y) => {
    return Math.atan2(y + 63, x * .84);
  })}`);

  for (const side of [
    "L",
    "R"
  ]) {
    add(`Ear${side}`, [
      -22,
      -18,
      44,
      36
    ], `<ellipse rx="19" ry="14" fill="url(#blush)"/>
      <path d="M-12 1 Q-9 -10 5 -9 Q17 -7 16 2 Q14 9 4 9 Q-9 9 -12 1" fill="#fc8246" opacity=".8"/>
      <path d="M0 10 Q10 9 15 4 L11 9 Q7 13 0 10" fill="#b93b29" opacity=".42"/>
      <ellipse cx="7" cy="-2" rx="3.2" ry="1.7" fill="#ffeed0"/><circle cx="12" cy="1" r="1.25" fill="#fff8db"/>`);
    add(`Brow${side}`, [
      -11,
      -7,
      24,
      14
    ], "<path d=\"M-10 1 Q-2 -8 9 2 Q-1 -3 -10 1\" fill=\"#81442c\" opacity=\".85\"/>");
  }

  eyes(rig);
  const billBox: TBox = [
    -21,
    -6,
    42,
    45
  ];

  add("Mandible", billBox, `<path d="M-11 12 Q-1 0 12 12 C12 37 -8 38 -11 12" fill="#642f32" stroke="#572c2d" stroke-width="2.2"/>
    <path d="M-9 22 Q1 15 10 21 Q5 31 0 30 Q-7 28 -9 22" fill="url(#pink)"/>
    <path d="M-10 22 Q0 30 11 21 Q1 41 -10 22" fill="#ef7534" stroke="#693434" stroke-width="1.35"/>`);
  const upper = "M-15 13 Q-14 1 -1 1 Q15 1 16 14 Q9 13 1 25 Q-7 14 -15 13Z";

  add("Nose_Bill", billBox, `<path d="${upper}" fill="url(#nose)"/>`);
  add("BillGloss", billBox, `<path d="${upper}" fill="url(#shade)" stroke="#643431" stroke-width="2.5"/>
    <path d="M-10 7 Q-3 0 7 5 Q-5 4 -6 9" fill="#ffeb90" opacity=".9"/>
    <path d="M3 19 Q6 10 12 10 L10 13Z" fill="#a4302a" opacity=".46"/>
    <path d="M-8 9l1 -.4 M7 9l-1 -.4" stroke="#904332" stroke-width="1.8"/>
    <path d="M-3 8 Q-1 6 1 7" fill="none" stroke="#fff7de" stroke-width="2.4"/>`);
}
