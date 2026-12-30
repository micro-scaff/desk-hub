import type TKind from "@/modules/pets/model/TKind";

import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

function tail(anatomy: TKind<"waddle">, {
  add
}: IArt): void {
  const box: TBox = [
    -67,
    -40,
    75,
    74
  ];

  const d = anatomy === "duck"
    ? "M3 8 C-9 -33 -31 -3 -58 -33 Q-64 -25 -50 -11 L-61 -16 C-60 16 -39 30 2 25 Z"
    : (anatomy === "chick" ? "M3 -8 C-19 -21 -68 -36 -44 -13 Q-68 -14 -45 6 Q-52 13 -34 18 L2 22 Z"
      : "M4 -9 Q-22 -10 -53 14 Q-29 24 3 18Z");

  add("Base_Tail", box, `<path d="${d}" fill="url(#base)"/>`);
  add("Tail", box, `<path d="${d}" fill="url(#shade)" stroke="#513234" stroke-width="3"/>
    <path d="M-44 1 Q-34 7 -12 1 Q-32 12 -44 1 M-44 7 Q-35 14 -17 12 Q-30 17 -44 7" fill="#ffedbd" opacity=".69"/>
    ${anatomy === "duck" ? "<path d=\"M-50 -11 Q-40 -2 -27 -2\" stroke=\"#bb823d\" fill=\"none\" stroke-width=\"2\"/><path d=\"M-53 -24 Q-44 -10 -21 -11 Q-46 -6 -53 -24\" fill=\"#fffbd8\"/>" : ""}`);
}

function toes(anatomy: TKind<"waddle">, {
  add
}: IArt, s: string): void {
  const box: TBox = [
    -25,
    -37,
    56,
    54
  ];

  const chick = anatomy === "chick";

  const d = chick
    ? "M-5 -30 Q-2 -35 4 -30 L5 -6 C21 -8 23 1 17 3 L10 3 Q22 11 14 12 L1 6 Q0 15 -6 13 Q-11 11 -8 4 Q-22 7 -18 0 Q-14 -5 -6 -5Z"
    : "M-9 -28 Q-2 -36 9 -28 L10 -9 Q21 -9 24 -1 Q26 4 22 5 Q17 5 14 10 Q11 14 6 12 Q-4 8 -10 12 Q-21 13 -20 5 Q-18 -6 -9 -8 Z";

  add(`Paws_Foot${s}`, box, `<path d="${d}" fill="url(#paws)"/>`);
  add(`Foot${s}`, box, `<path d="${d}" stroke="#5e322a" stroke-width="2.7" fill="url(#shade)"/>
    <path d="${chick ? "M-5 -12h7 M-6 -8h7 M-7 4L-5 0 M1 6L3 2 M10 3L5 -1" : "M-8 -11 Q-2 -9 8 -12 M-11 8 L-5 -3 M9 8 Q8 2 3 -3 M20 2L10 -4"}" fill="none" stroke="#a24529" stroke-width="1.8"/>
    <path d="M-13 1l2 -1 M-4 4l1 -2 M10 0l2 1" fill="none" stroke="#fff6c8" stroke-width="2.6" opacity=".8"/>`);
}

/**
 * 尾羽、双脚和蛋形下腹，上层胸绒随呼吸起伏。
 * @param anatomy 造型模板。
 * @param rig 图集。
 * @returns {void} 无返回值。
 */
export default function body(anatomy: TKind<"waddle">, rig: IArt): void {
  const {
    add
  } = rig;

  tail(anatomy, rig);
  toes(anatomy, rig, "R");
  toes(anatomy, rig, "L");
  const box: TBox = [
    -81,
    -78,
    158,
    143
  ];

  const penguin = anatomy === "penguin";

  const shape = anatomy === "duck"
    ? "M-73 -2 C-68 -43 -17 -57 22 -50 C67 -42 84 8 52 37 C22 69 -52 58 -68 24 Q-74 11 -73 -2Z"
    : (penguin
      ? "M-61 -10 C-59 -61 -34 -74 2 -73 C50 -72 58 -45 63 -10 C72 42 46 58 0 58 C-39 58 -72 41 -61 -10Z"
      : "M-70 -9 C-69 -60 -16 -65 19 -57 C49 -52 68 -35 70 -6 L74 -8 L70 1 Q69 25 55 37 L58 38 Q48 47 25 49 L30 52 Q0 59 -28 52 L-24 50 Q-66 46 -68 11 L-72 14 L-71 2 L-74 4Z");

  add("Base_Body", box, `<path d="${shape}" fill="url(#base)"/>`);
  const belly = penguin ? "M-50 6 Q-49 -54 2 -54 Q49 -56 51 7 Q52 53 0 56 Q-50 54 -50 6" : "M-48 -11 Q-15 -43 24 -33 Q48 -25 47 -2 Q51 41 5 51 Q-39 53 -48 -11";

  add("Belly_Tummy", box, `<path d="${belly}" fill="url(#belly)"/>`);
  add("Chest_Bib", [
    -57,
    -51,
    116,
    83
  ], "<path d=\"M-51 -19 Q0 -72 51 -20 Q50 6 31 14 L32 10 Q18 17 7 15 L8 18 Q-15 19 -25 10 L-22 15 Q-49 7 -51 -19Z\" fill=\"url(#chest)\"/>");
  add("Torso", box, `<path d="${shape}" fill="url(#velvet)" stroke="#523032" stroke-width="3.25"/>
    <path d="M-52 -14 Q0 -68 52 -14 Q52 5 28 14 L30 10 Q12 20 0 16 Q-20 18 -29 10 L-27 14 Q-49 8 -52 -14" fill="url(#ruff)" opacity=".69"/>
    <path d="M-33 3 Q-28 13 -17 8 Q-22 19 -33 3 M-14 12 Q-6 22 3 16 Q-4 28 -14 12 M7 12 Q18 16 27 7 Q20 21 7 12 M-29 24 Q-17 28 -9 24 Q-20 34 -29 24 M0 30 Q13 34 21 29 Q10 39 0 30" fill="#fffdfa" opacity=".92"/>
    ${hairs("bibDown", shape, box, x => {
    return 1.57 - x * .01;
  })}`);
}
