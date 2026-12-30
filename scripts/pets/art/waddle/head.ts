import type TKind from "@/modules/pets/model/TKind";

import eyes from "../eyes.ts";
import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";

function plume(anatomy: TKind<"waddle">, {
  add
}: IArt): void {
  const chick = anatomy === "chick";

  const d = chick ? "M-25 4 C-41 -6 -32 -25 -21 -17 C-25 -39 3 -39 4 -20 C20 -34 29 -15 14 4 Z" : (anatomy === "duck"
    ? "M-23 5 Q-22 -9 -42 -13 Q-35 -20 -21 -17 Q-16 -16 -11 -13 Q-13 -22 -24 -25 C-16 -32 4 -24 6 -9 Q12 -16 21 -14 Q12 -6 16 6Z"
    : "M-15 8 Q-19 -5 -26 -9 Q-16 -11 -7 -5 L-11 -15 Q5 -9 8 -4 Q13 -11 23 -9 Q14 -4 16 5Z");

  const box: TBox = [
    -47,
    -39,
    80,
    52
  ];

  add("Base_Plume", box, `<path d="${d}" fill="url(#base)"/>`);
  add("Plume", box, `<path d="${d}" fill="${chick ? "#f36354" : "url(#shade)"}" stroke="#523236" stroke-width="3"/>
    ${chick ? "<path d=\"M-28 -12Q-26 -15 -24 -12 M-15 -23Q-12 -29 -6 -26 M11 -17L14 -18\" fill=\"none\" stroke=\"#ffbb92\" stroke-width=\"4\"/><path d=\"M-31 -5 Q-10 -10 20 -10 L13 6 L-20 7Z\" fill=\"#af322d\" opacity=\".29\"/>" : "<path d=\"M-24 -8 Q-14 -8 -7 -2 Q-12 -11 -24 -8 M-10 -13 Q-4 -10 -2 -4 L-4 -10Z\" fill=\"#ffe6ad\" opacity=\".52\"/>"}`);
}

/**
 * 叠放头部的羽冠、可变花色、浅色面罩与双眼。
 * @param anatomy 造型模板。
 * @param rig 本次绘制使用的图集。
 * @returns {void} 无返回值。
 */
export default function head(anatomy: TKind<"waddle">, rig: IArt): void {
  const {
    add
  } = rig;

  const duck = anatomy === "duck";

  const penguin = anatomy === "penguin";

  plume(anatomy, rig);
  const box: TBox = [
    -91,
    -72,
    182,
    145
  ];

  const skull = duck
    ? "M-73 -4 C-73 -46 -42 -65 0 -65 C42 -65 71 -42 71 -8 C83 9 83 29 68 42 C45 62 -30 69 -62 47 Q-85 32 -80 12 L-85 14 Q-83 3 -73 -4 Z"
    : (penguin
      ? "M-74 5 C-74 -38 -47 -67 0 -67 C46 -67 74 -35 74 5 C80 39 52 61 3 61 C-55 62 -80 40 -74 5 Z"
      : "M-78 -1 Q-79 -18 -68 -33 L-73 -32 Q-55 -59 -23 -60 L-27 -64 Q-15 -64 -10 -63 C27 -68 61 -55 73 -26 L70 -27 Q79 -13 78 3 L84 1 L81 12 L86 13 L81 17 Q81 24 77 28 L80 28 Q73 40 65 42 L67 44 Q52 55 35 55 L39 57 Q0 67 -33 57 L-32 55 Q-57 54 -72 39 L-68 38 Q-80 31 -83 23 L-79 22 L-85 14 L-81 13 L-85 4 L-78 6 Z");

  add("Base_Head", box, `<path d="${skull}" fill="url(#base)"/>`);
  const cap = {
    Patch: "M-68 -5 C-63 -34 -42 -51 -12 -54 C-17 -43 -21 -36 -44 -31 L-39 -29 Q-56 -25 -68 -5",
    Spots: "M-36 -40 a5 6 30 1 0 .01 0 M-19 -49 a3.5 4 45 1 0 .1 0 M-51 -29 a4 5 35 1 0 .1 0 M-33 -27 a2.7 3 18 1 0 .1 0",
    Stripes: "M-52 -33 Q-38 -50 -21 -50 Q-31 -45 -33 -38 Q-43 -40 -52 -33 M-67 -10 Q-60 -31 -40 -30 L-50 -24 L-48 -23 Q-58 -22 -67 -10 M-28 -35 L-17 -49 L-15 -38 L-10 -43 Q-11 -33 -23 -27 L-20 -35Z"
  };

  for (const [
    type,
    d
  ] of Object.entries(cap)) {
    add(`Ink_${type}`, [
      -73,
      -58,
      146,
      60
    ], `<path d="${d}" fill="url(#ink)"/><path d="${d}" transform="scale(-1 1)" fill="url(#ink)"/>`);
  }

  const face = penguin
    ? "M0 -13 C-20 -44 -57 -28 -61 8 Q-66 50 -17 53 Q-5 56 0 54 C32 56 66 44 62 11 C58 -26 23 -44 0 -13"
    : (duck ? "M-70 18 Q-47 14 -34 26 Q-3 40 22 29 Q48 13 70 17 Q67 50 0 54 Q-68 53 -70 18"
      : "M-69 15 Q-57 5 -38 18 Q-41 12 -45 10 Q-30 10 -26 15 Q0 25 28 13 Q33 10 44 11 L38 17 Q59 5 70 16 Q68 42 39 46 L44 48 Q29 53 19 49 L21 51 Q4 57 -20 51 L-18 49 Q-30 52 -45 47 L-41 46 Q-63 42 -69 15");

  add("Chest_Mask", [
    -74,
    -36,
    148,
    98
  ], `<path d="${face}" fill="url(#chest)" opacity="${duck ? .78 : 1}"/>`);
  add("Down", box, `<path d="${skull}" fill="url(#velvet)" stroke="#503236" stroke-width="3.4"/>
    <path d="M-62 -25 Q-50 -57 -8 -59 Q42 -64 62 -27" stroke="url(#rim)" opacity=".66" stroke-width="2.3" fill="none"/>
    <path d="M-53 -32 Q-40 -55 -11 -54 L-22 -50 L-16 -49 Q-33 -49 -53 -32 M-9 -52 L-3 -55 Q1 -51 -9 -52 M40 -42 Q52 -37 55 -29 L43 -36Z" fill="#fff8d5" opacity="${penguin ? .3 : .77}"/>
    <path d="M-45 42 Q-34 48 -26 46 Q0 54 23 47 Q34 48 43 43 Q33 52 18 50 L22 52 Q-1 57 -27 51 L-25 50 Q-35 51 -45 42" fill="#fffbdb" opacity=".63"/>
    ${hairs("down", skull, box, (x, y) => {
    return Math.atan2(y + 68, .89 * x);
  })}`);

  for (const side of [
    "L",
    "R"
  ]) {
    add(`Blush${side}`, [
      -23,
      -19,
      46,
      38
    ], `<ellipse rx="22" ry="16" fill="url(#blush)"/>
      <path d="M-9 2l3 -5 M-1 2l3 -6 M6 2l3 -5" fill="none" stroke="#cb524d" stroke-width="2.2" opacity=".59"/>
      <path d="M-11 -6l3 -2 M-3 -9h.4" stroke="#fff7e4" stroke-width="2.6" opacity=".87"/>`);
    add(`Brow${side}`, [
      -13,
      -7,
      26,
      14
    ], "<path d=\"M-11 2Q0 -7 11 2Q-1 -2 -11 2\" fill=\"#794131\" opacity=\".8\"/>");
  }

  eyes(rig);
}
