import type TKind from "@/modules/pets/model/TKind";

import eyes from "../eyes.ts";
import type {
  IArt
} from "../types.ts";

/**
 * 绘制可随视线移动的眼罩、眉线、吻部及两侧胡须。
 * @param anatomy 造型模板。
 * @param rig 图层收集器。
 * @returns {void} 无返回值。
 */
export default function face(anatomy: TKind<"forest">, rig: IArt): void {
  const {
    add
  } = rig;

  const fox = anatomy === "fox";

  const ferret = anatomy === "ferret";

  const mask = ferret ? "M-61 10 Q-55 -18 -39 -19 Q-23 -20 -13 -8 L0 -6 L0 1 L-18 10 Q-35 24 -54 17 L-51 15Z" : "M-51 -9 Q-26 -28 -14 -1 Q-20 6 -27 21 L-33 30 L-35 24 L-42 31 Q-54 14 -51 -9";

  if (!fox) {
    add("Ink_Band", [
      -65,
      -23,
      130,
      58
    ], [
      -1,
      1
    ].map(x => {
      return `<path d="${mask}" fill="url(#ink)" transform="scale(${x} 1)" opacity=".9"/>`;
    }).join(""));
  }

  for (const side of [
    "L",
    "R"
  ]) {
    add(`Blush${side}`, [
      -22,
      -12,
      44,
      24
    ], `<ellipse rx="21" ry="11" fill="url(#blush)"/>
    <path d="M-6 3l3 -4 M0 4l3 -4 M6 3l3 -4" stroke="#d75854" stroke-width="1.3" opacity=".55"/>
    <ellipse cx="-5" cy="-3" rx="2.2" ry="1.4" fill="#fffae5"/><circle cy="-4" r=".9" fill="white"/>`);
    add(`Brow${side}`, [
      -19,
      -32,
      40,
      29
    ], `<path d="M-9 -24 Q-3 -32 11 -23 Q0 -26 -9 -24" fill="#713738"/>
      ${fox ? "<path d=\"M11 -10 Q16 -7 20 -14 Q19 -5 12 -5Z\" fill=\"#452333\"/>" : ""}`);
    add(`Whisker${side}`, [
      18,
      8,
      64,
      28
    ], "<path d=\"M22 20 Q48 11 75 14 Q48 13 22 21 M24 23 Q55 21 75 32 Q54 23 24 24\" fill=\"#623335\" stroke=\"#623335\" stroke-width=\".35\"/>");
  }

  eyes(rig, fox ? "" : "<path d=\"M-14 5 Q0 -8 14 5\" stroke=\"#ffd290\" stroke-width=\"5.6\" opacity=\".58\" fill=\"none\"/>");
  const muzzle = fox ? "M-23 30 C-26 19 -9 12 -5 3 Q0 -6 5 3 C9 12 26 19 23 30 Q21 41 0 42 Q-21 41 -23 30" : "M-27 21 Q-25 8 -11 7 Q-3 3 9 6 Q27 8 27 21 Q30 37 0 39 Q-29 37 -27 21";

  const nose = fox ? "M-9 18 Q-8 12 0 13 Q10 13 9 18 Q5 25 0 25 Q-5 25 -9 18" : "M-10 14 Q-8 8 0 9 Q10 9 10 14 Q8 21 0 21 Q-7 21 -10 14";

  const dy = fox ? 4 : 0;

  add("Muzzle", [
    -32,
    -4,
    64,
    52
  ], `<ellipse cy="30" rx="31" ry="17" fill="url(#shadow)" opacity=".32"/>
    <path d="${muzzle}" fill="#fffaeb"/><path d="${muzzle}" fill="url(#gloss)" opacity=".47"/>
    <path d="M-16 19h.1 M-12 22h.1 M-17 24h.1 M16 19h.1 M12 22h.1 M17 24h.1" stroke="#b16157" stroke-width="1.25" opacity=".55"/>`);
  add("Mouth", [
    -14,
    19,
    28,
    25
  ], `<g transform="translate(0 ${dy})"><path d="M-9 22 Q0 19 9 22 Q9 36 0 36 Q-10 36 -9 22" fill="#692d43"/>
    <path d="M-7 31 Q0 26 7 31 Q0 39 -7 31" fill="url(#pink)"/></g>`);
  add("Smile", [
    -15,
    13,
    30,
    24
  ], `<path d="M-11 22 Q-6 28 0 22 Q6 28 11 22 M0 21v2" transform="translate(0 ${dy})" fill="none" stroke="#582736" stroke-width="2.35"/>`);
  add("Nose_Button", [
    -15,
    6,
    30,
    22
  ], `<path d="${nose}" fill="url(#nose)"/>`);
  add("NoseLight", [
    -16,
    6,
    32,
    23
  ], `<path d="${nose}" fill="url(#gloss)" stroke="#512b34" stroke-width="1.7"/>
    <ellipse cx="-2.5" cy="${12 + dy}" rx="3.1" ry="1.4" fill="#fff7e2"/><circle cx="2.6" cy="${12 + dy}" r=".84" fill="white"/>
    <path d="M-7 15l2 2 M7 15l-2 2" stroke="#512b34" stroke-width="1.7" transform="translate(0 ${dy})"/>`);
}
