import type TPetDefinition from "@/modules/pets/species/TPetDefinition";
import type TKind from "@/modules/pets/model/TKind";

import hairs from "../fur.ts";
import type {
  IArt,
  TBox
} from "../types.ts";
import body from "./body.ts";
import face from "./face.ts";
import head from "./head.ts";
import play from "./play.ts";

const treats: Record<TKind<"small">, string> = {
  rabbit: `<path d="M-6 23 Q-29 30 -28 46 Q-18 47 -9 38 Q-12 47 -8 53 Q2 49 2 38 Q9 46 20 45 Q17 27 5 24" fill="#93ca48" stroke="#55622a" stroke-width="2.4"/>
    <path d="M-2 29 Q-3 47 -7 48 M-4 29L-22 42 M3 29L16 41" stroke="#557c36" stroke-width="2" fill="none"/>
    <path d="M-3 -4 C-9 2 -22 22 -14 29 Q-4 39 10 33 Q22 30 12 10 Q5 -7 -3 -4Z" fill="#fe8844" stroke="#853f25" stroke-width="2.5"/>
    <path d="M-10 20 Q-3 33 14 23 Q12 35 -5 31 Q-13 30 -10 20" fill="#de5122" opacity=".62"/>
    <path d="M-7 8l6 -1 M8 12l-6 1 M-11 18l8 -1 M1 25l7 -2" stroke="#c04e24" stroke-width="1.9"/>
    <path d="M0 1 Q-6 9 -6 14" stroke="#ffe58a" stroke-width="3" fill="none"/>`,
  hamster: `<path d="M-3 -3 Q-20 16 -14 31 Q1 50 14 29 Q18 14 3 -3Z" fill="#715056" stroke="#4e2b34" stroke-width="2.5"/>
    <path d="M0 -1 Q-20 23 -6 35 Q-14 27 0 -1 M1 0 Q9 17 3 36 Q15 20 1 0" fill="#ffdc97"/>
    <path d="M0 1 Q-5 19 0 31 Q2 24 0 1" fill="#fff4d3"/>
    <path d="M-7 6 Q-1 0 6 6 L3 -4 L-3 -4Z" fill="#fff0ae"/>`,
  "guinea-pig": `<path d="M0 -4 Q-22 -5 -20 7 Q-34 12 -27 22 Q-29 33 -14 35 Q-11 45 4 39 Q17 45 19 33 Q32 29 27 19 Q33 11 16 6 Q16 -2 0 -4Z" stroke="#43632d" stroke-width="2.3" fill="#79bc40"/>
    <path d="M-1 0L6 47 M3 22 Q-12 22 -18 13 M3 26 Q12 23 19 13 M4 34 L-15 28 M6 35 L20 26" fill="none" stroke="#d6ee7f" stroke-width="3.6"/>
    <path d="M-24 14 Q-17 10 -17 4 Q-11 5 -7 0 M19 10 Q24 10 24 15" stroke="#eef7b4" fill="none" stroke-width="2"/>`,
  chinchilla: `<path d="M-4 38L6 0 M4 38 L-7 1 M-15 34L14 4" fill="none" stroke="#657c33" stroke-width="3"/>
    <path d="M0 27 Q-29 26 -23 2 Q-5 2 0 27 M-3 24 Q1 4 21 8 Q17 25 -3 24" fill="#9ccc57" stroke="#597535" stroke-width="2"/>
    <path d="M-3 25L-18 9 M2 21 L17 12 M-10 40L-1 16 M2 42L-8 20" stroke="#f5df89" stroke-width="2.6"/>
    <g fill="#efbb57" stroke="#8e5c37" stroke-width="1.1">
      <ellipse cx="-3" cy="5" rx="4" ry="8" transform="rotate(-24 -3 5)"/><ellipse cx="4" cy="10" rx="4" ry="8" transform="rotate(28 4 10)"/>
      <ellipse cx="-3" cy="14" rx="4" ry="7" transform="rotate(-24 -3 14)"/></g>`
};

/**
 * 绘制兔尾的绒球和龙猫分色的羽状长尾，仓鼠与豚鼠无需露出尾巴。
 * @param anatomy 造型模板。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @returns {void} 无返回值。
 */
function tail(anatomy: TKind<"small">, {
  add
}: IArt): void {
  if (anatomy === "rabbit") {
    const puff = "M-21 -2 Q-24 -10 -16 -13 Q-12 -22 -4 -19 Q3 -26 9 -18 Q19 -19 20 -8 Q26 -1 20 6 Q20 15 11 16 Q5 23 -3 19 Q-14 22 -16 14 Q-25 11 -21 -2";

    const box: TBox = [
      -28,
      -27,
      56,
      54
    ];

    add("Tip_Cap", box, `<path d="${puff}" fill="url(#tip)"/>`);
    add("TailLight", box, `<path d="${puff}" fill="url(#velvet)" stroke="#62383c" stroke-width="2.7"/>
      <path d="M-18 -2 Q-15 -10 -8 -9 Q-5 -15 1 -11 Q-4 -18 -10 -13 Q-18 -12 -18 -2" fill="#fff" opacity=".88"/>
      ${hairs("puff", puff, box, (x, y) => {
    return Math.atan2(y, x);
  })}`);
  } else if (anatomy === "chinchilla") {
    const plume = "M-20 22 C-59 35 -107 16 -108 -18 L-112 -15 Q-123 -47 -108 -71 L-114 -68 Q-107 -93 -78 -98 L-84 -94 C-57 -97 -39 -77 -52 -54 Q-60 -44 -71 -46 L-69 -51 Q-84 -37 -69 -23 L-71 -30 Q-61 -10 -24 -9Z";

    const box: TBox = [
      -123,
      -104,
      111,
      141
    ];

    add("Base_Tail", box, `<path d="${plume}" fill="url(#base)"/>`);
    add("Tip_Cap", box, "<path d=\"M-113 -70 Q-105 -91 -81 -97 L-85 -93 C-54 -95 -41 -75 -53 -54 Q-60 -45 -70 -46 L-69 -52 L-78 -41 L-82 -49 Q-90 -52 -95 -37 L-95 -47 Q-110 -41 -115 -23 Q-120 -55 -108 -72Z\" fill=\"url(#tip)\"/>");
    add("TailLight", box, `<path d="${plume}" fill="url(#shade)" stroke="#563945" stroke-width="3.4"/>
      <path d="M-110 -56 Q-101 -92 -66 -85 Q-86 -90 -108 -68 L-104 -71Z M-106 -25 Q-90 3 -80 5 L-85 0 Q-66 14 -57 15 Q-93 9 -106 -25" fill="#fff6e6" opacity=".62"/>
      <path d="M-96 -27 Q-98 -68 -70 -68 Q-90 -71 -96 -55 L-95 -60 Q-103 -50 -96 -27 M-89 -3 Q-73 11 -53 5 Q-79 6 -89 -3" fill="#55405d" opacity=".35"/>
      ${hairs("plume", plume, box, (x, y) => {
    return Math.atan2(-x - 68, y + 48);
  })}`);
  }
}

/**
 * 按远近装配绒毛小宠的原画，掌心捧住食物，玩具可以越过脚掌。
 * @param rig 图层收集器。
 * @param pet 身体、进食和玩具模板。
 * @returns {void} 无返回值。
 */
export default function art(rig: IArt, pet: TPetDefinition<"small">): void {
  const {
    anatomy, motion
  } = pet;

  rig.add("Shadow", [
    10,
    216,
    236,
    40
  ], "<ellipse cx=\"128\" cy=\"237\" rx=\"114\" ry=\"16\" fill=\"url(#shadow)\"/>");
  play(motion.play, rig, false);
  tail(anatomy, rig);
  body(rig, anatomy, anatomy, () => {
    head(anatomy, rig);
    face(anatomy, rig);
    rig.add("Treat", [
      -36,
      -8,
      72,
      65
    ], treats[motion.feed]);
  });
  play(motion.play, rig, true);
}
