import hairs from "./fur.ts";
import leg from "./legs.ts";
import type {
  IArt,
  TBox
} from "./types.ts";

const line = "#693831";

function tail({
  dog, add
}: IArt): void {
  const d = dog
    ? "M-32 27 Q-72 38 -91 9 Q-107 -9 -94 -47 Q-94 -40 -89 -39 Q-87 -53 -69 -64 Q-74 -54 -68 -48 Q-52 -39 -61 -15 L-54 -20 Q-52 -8 -59 -2 Q-56 4 -30 2Z"
    : "M-28 30 Q-96 29 -94 -28 Q-93 -67 -69 -64 C-49 -61 -67 -32 -60 -14 Q-56 2 -30 1Z";

  const box: TBox = [
    -104,
    -70,
    83,
    108
  ];

  add("Base_Tail", box, `<path d="${d}" fill="url(#base)" stroke="${line}" stroke-width="3.3"/>`);
  add(
      "Ink_Rings",
      box,
      "<path d=\"M-93 -24 Q-79 -13 -62 -21 L-60 -12 Q-76 -3 -92 -12Z M-89 -3 Q-69 7 -58 -6 L-53 0 Q-69 14 -82 8Z\" fill=\"url(#ink)\"/>"
  );
  const cap = dog
    ? "M-94 -46 L-89 -38 Q-85 -56 -69 -63 Q-74 -51 -65 -44 Q-56 -35 -60 -22 L-70 -29 L-67 -22 Q-80 -30 -97 -18 Q-99 -34 -94 -46"
    : "M-93 -28 Q-92 -66 -69 -63 C-55 -61 -61 -43 -61 -28 Q-71 -36 -79 -30 L-77 -35Z";

  add("Tip_Cap", box, `<path d="${cap}" fill="url(#tip)"/>`);
  add(
      "TailLight",
      box,
      `<path d="${d}" fill="url(#shade)" stroke="${line}" stroke-width="1.6"/>${hairs("tail", d, box, (_x, y) => {
        return 1.6 - Math.max(0, y + 20) * 0.018;
      })}
    <path d="M-89 -36 Q-87 -55 -75 -56 Q-84 -49 -82 -43 L-85 -46Z" fill="#fff" opacity=".82"/>`
  );
}

/**
 * 将背部斑纹、腹部和毛发光影绘制到独立图层。
 * @param rig 当前物种的图层构造器。
 * @returns {void} 无返回值。
 */
function torso(rig: IArt): void {
  const {
    add
  } = rig;

  const box: TBox = [
    -61,
    -57,
    122,
    115
  ];

  const d = "M-54 9 C-57 -29 -33 -50 0 -50 C37 -50 53 -28 54 10 C54 46 31 53 0 53 C-40 53 -55 43 -54 9Z";

  add("Base_Body", box, `<path d="${d}" fill="url(#base)" stroke="${line}" stroke-width="3.3"/>`);
  const marks = {
    Stripes: "M-41 -29 Q-36 31 -29 -39Z M-24 -42 Q-16 31 -5 -48Z M0 -48 Q8 19 17 -46Z",
    Spots: "M-48 -4 a12 11 0 1 0 24 0 a12 11 0 1 0 -24 0 M-22 -20 a14 14 0 1 0 28 0 a14 14 0 1 0 -28 0",
    Patch: "M-49 -10 Q-40 -50 0 -48 Q33 -49 47 -17 Q4 3 -16 -12 Q-32 18 -49 3Z"
  };

  for (const [
    type,
    path
  ] of Object.entries(marks)) {

    add(`Ink_Back${type}`, box, `<path d="${path}" fill="url(#ink)"/>`);
  }

  add("Belly_Body", box, "<path d=\"M-48 19 Q-28 -13 7 -8 Q51 -4 49 25 Q43 52 2 52 Q-46 52 -48 19\" fill=\"url(#belly)\"/>");
  add(
      "BodyLight",
      box,
      `<path d="${d}" stroke="${line}" stroke-width="1.45" fill="url(#shade)"/>${hairs("body", d, box, x => {
        return 1.57 - 0.013 * x;
      })}`
  );
}

/**
 * 将胸毛放在两只前爪上方。
 * @param rig 当前物种的图层构造器。
 * @returns {void} 无返回值。
 */
function chest(rig: IArt): void {
  const {
    add
  } = rig;

  const d = "M-35 -36 Q0 -53 36 -31 Q40 -8 29 -3 L32 1 Q29 6 22 7 Q15 17 5 15 L1 23 L-7 16 Q-26 14 -26 6 L-32 5 L-30 0 Q-39 -7 -35 -36";

  const box: TBox = [
    -42,
    -49,
    84,
    77
  ];

  add("Chest_Bib", box, `<path d="${d}" fill="url(#chest)"/>`);
  add(
      "Ruff",
      box,
      `<path d="${d}" fill="url(#shade)"/><path d="M-23 -4 Q-11 5 -4 2 Q8 10 23 -4 Q9 6 1 -4 Q-10 0 -23 -4" fill="white" opacity=".65"/>`
  );
}

/**
 * 按遮挡顺序绘制投影、尾巴、四肢和躯干，侧身时远侧前腿藏在腹部后方。
 * @param rig 当前物种的图层构造器。
 * @returns {void} 无返回值。
 */
export default function body(rig: IArt): void {
  const {
    add
  } = rig;

  add("Shadow", [
    14,
    216,
    232,
    39
  ], "<ellipse cx=\"130\" cy=\"237\" rx=\"112\" ry=\"15\" fill=\"url(#shadow)\"/>");
  tail(rig);
  leg(rig, "HR");
  leg(rig, "FR", true);
  torso(rig);
  leg(rig, "FR");
  leg(rig, "HL");
  leg(rig, "FL");
  chest(rig);
}
