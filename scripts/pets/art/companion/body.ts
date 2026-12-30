import hairs from "../fur.ts";
import leg from "./legs.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

const line = "#693831";

function tail({
  add
}: IArt, dog: boolean): void {
  const d = dog
    ? "M-31 28 Q-68 37 -90 12 L-85 13 Q-101 2 -100 -21 L-97 -16 Q-100 -42 -83 -54 L-86 -48 Q-75 -62 -61 -60 Q-69 -56 -66 -48 Q-52 -35 -60 -17 L-54 -22 Q-54 -10 -61 -4 Q-56 4 -30 2Z"
    : "M-28 30 C-74 33 -105 -1 -94 -42 C-90 -60 -74 -68 -62 -60 C-51 -51 -68 -39 -66 -23 Q-65 -1 -30 1Z";

  const box: TBox = [
    -104,
    -70,
    83,
    108
  ];

  add("Base_Tail", box, `<path d="${d}" fill="url(#base)"/>`);
  add(
      "Ink_Rings",
      box,
      "<path d=\"M-94 -25 Q-80 -15 -65 -22 L-63 -13 Q-78 -6 -93 -13Z M-90 -5 Q-72 6 -59 -6 L-54 0 Q-69 14 -83 7Z\" fill=\"url(#ink)\"/>"
  );
  const cap = dog
    ? "M-96 -16 Q-100 -42 -84 -52 L-87 -46 Q-75 -61 -63 -59 Q-69 -55 -67 -48 Q-54 -35 -60 -20 L-68 -27 L-66 -21 Q-77 -27 -88 -19 L-86 -24Z"
    : "M-94 -27 Q-96 -61 -73 -62 C-52 -63 -60 -46 -66 -31 Q-73 -34 -82 -30 L-79 -35Z";

  add("Tip_Cap", box, `<path d="${cap}" fill="url(#tip)"/>`);
  add(
      "TailLight",
      box,
      `<path d="${d}" fill="url(#shade)" stroke="${line}" stroke-width="3.1"/>${hairs("tail", d, box, (_x, y) => {
        return 1.58 - (y + 25) * 0.027;
      })}
    <path d="M-90 -31 Q-88 -50 -74 -54 Q-85 -45 -84 -38 L-86 -41Z M-91 -16 Q-88 -2 -78 3 L-83 2 Q-73 12 -69 13 Q-90 4 -91 -16" fill="#fffcdd" opacity=".69"/>
    <path d="M-68 -34 Q-78 -2 -53 5 L-55 11 Q-78 5 -68 -34" fill="#a34a34" opacity=".21"/>`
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

  add("Base_Body", box, `<path d="${d}" fill="url(#base)"/>`);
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

  add("Belly_Body", box, "<path d=\"M-38 25 Q-33 10 -21 6 L-24 10 Q-6 -8 20 -4 L14 -2 Q49 -4 48 25 Q44 52 2 52 Q-34 52 -38 25\" fill=\"url(#belly)\"/>");
  add(
      "BodyLight",
      box,
      `<path d="${d}" stroke="${line}" stroke-width="3.1" fill="url(#shade)"/>
      <path d="${d}" fill="url(#velvet)" opacity=".75"/>
      <path d="M-46 -15 Q-33 -46 0 -46 Q-21 -42 -29 -33 L-25 -34 Q-38 -27 -46 -15" fill="#fff6cc" opacity=".7"/>${hairs("body", d, box, x => {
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

  const d = "M-35 -34 Q-1 -48 35 -34 Q39 -12 30 -6 L35 -7 Q33 2 24 4 L28 6 Q24 14 15 14 L17 16 Q10 18 2 23 Q-2 18 -11 17 L-17 16 L-14 14 Q-23 13 -28 6 L-24 4 Q-31 3 -35 -6 L-30 -5 Q-37 -14 -35 -34Z";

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
      `<path d="${d}" fill="url(#ruff)"/>
      <path d="M-33 -23 Q0 -5 33 -25 Q22 -10 15 -10 L18 -13 Q4 -6 -2 -4 L-11 -10 L-10 -6 Q-27 -11 -33 -23" fill="#9f4837" opacity=".12"/>
      <path d="M-30 -11 Q-20 1 -5 -1 L-9 -5 Q1 2 17 -3 L13 1 Q21 0 29 -7 Q24 5 12 5 L14 2 Q7 8 -1 7 L2 5 Q-14 6 -24 0 L-20 0Z" fill="white" opacity=".86"/>
      <path d="M-20 6 Q-6 12 9 8 L6 11 Q10 11 17 8 Q10 15 -2 13 L1 11 Q-12 13 -20 6" fill="#fffef7" opacity=".76"/>
      <path d="M-29 -9 Q-18 1 -9 -2 M-5 1 Q6 2 19 -3 M-14 7 Q-6 10 -1 9" fill="none" stroke="#d68661" opacity=".29"/>`
  );
}

/**
 * 按遮挡顺序绘制投影、尾巴、四肢和躯干，侧身时远侧前腿藏在腹部后方。
 * @param rig 图层收集器。
 * @param dog 是否使用犬类体形。
 * @returns {void} 无返回值。
 */
export default function body(rig: IArt, dog: boolean): void {
  const {
    add
  } = rig;

  add("Shadow", [
    14,
    216,
    232,
    39
  ], "<ellipse cx=\"130\" cy=\"237\" rx=\"112\" ry=\"15\" fill=\"url(#shadow)\"/>");
  tail(rig, dog);
  leg(rig, dog, "HR");
  leg(rig, dog, "FR", true);
  torso(rig);
  leg(rig, dog, "FR");
  leg(rig, dog, "HL");
  leg(rig, dog, "FL");
  chest(rig);
}
