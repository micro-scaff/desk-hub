import type TKind from "@/modules/pets/species/small/TKind";

import type {
  IArt
} from "../types.ts";

const treats: Record<TKind, string> = {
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
 * 分别准备胡萝卜、瓜子、生菜与牧草，球面条纹会随拨动滚转。
 * @param kind 小宠物种。
 * @param rig 原画图层收集器。
 * @param rig.add 在指定的纹理边界添加图层。
 * @returns {void} 无返回值。
 */
export default function props(kind: TKind, {
  add
}:IArt): void {
  add("Treat", [
    -36,
    -8,
    72,
    65
  ], treats[kind]);
  const color = {
    rabbit: "#ff7692",
    hamster: "#57c6c4",
    "guinea-pig": "#fc9e43",
    chinchilla: "#aa8cef"
  }[kind];

  add("BallShadow", [
    -24,
    -7,
    48,
    14
  ], "<ellipse rx=\"22\" ry=\"6\" fill=\"url(#shadow)\"/>");
  add("Ball", [
    -24,
    -24,
    48,
    48
  ], `<circle r="19" fill="${color}" stroke="#693a3e" stroke-width="2.5"/>
    <path d="M-17 -7 Q0 -15 17 -6 L18 1 Q4 -8 -18 0Z M-17 5 Q0 0 18 8 Q15 11 14 13 Q-1 6 -15 11Z" fill="#ffdf7a"/>
    <circle r="18.7" fill="url(#gloss)"/><ellipse cx="-6" cy="-10" rx="5" ry="3.4" fill="#fff"/><circle cx="3" cy="-13" r="1.8" fill="#fffae6"/>`);
}
